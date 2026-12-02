"""Reporte l'avancement de ChantierSync dans Notion et dans le backlog CSV.

Les mises à jour sont décrites dans ``suivi.json`` (même dossier) : pour
chaque exigence (code EF-…), un statut cible et une note datée ; plus un
paragraphe d'avancement destiné aux pages de suivi.

Ce que fait le script :

1. Base « Backlog ChantierSync » : pour chaque exigence listée, passe le
   « Statut » au statut cible **sans jamais le rétrograder** (À arbitrer /
   À faire < En cours < En revue < Terminé), et ajoute la note datée à la fin
   de « Arbitrage / notes » si elle n'y est pas déjà. Rejouer le script ne
   duplique donc rien.
2. Pages de suivi (facultatif, ``--page-suivi``) : ajoute en fin de page un
   titre « Avancement au … » suivi des points du journal, sauf si ce titre y
   figure déjà.
3. Backlog CSV (facultatif, ``--csv``) : applique les mêmes règles à l'export
   CSV du backlog (branche ``backlog`` : ``cadrage/backlog/Backlog_ChantierSync_v1.csv``),
   sans connexion à Notion.

Par défaut, le script ne fait qu'un **essai à blanc** : il lit Notion et
affiche ce qu'il changerait. Rien n'est écrit sans ``--appliquer``.

Prérequis Notion :
- une intégration interne (https://www.notion.so/my-integrations), dont le
  jeton est placé dans la variable d'environnement ``NOTION_JETON`` (jamais
  dans un fichier du dépôt) ;
- la base « Backlog ChantierSync » et les pages de suivi partagées avec cette
  intégration (menu « … » › Connexions).

Identifiant de la base : par défaut, celui de la source de données du
backlog relevé dans Notion. Si Notion répond 404 ou 400 à la lecture,
passez plutôt l'identifiant de la base (les 32 caractères de son lien) avec
``--base`` : le script en déduit la source de données.

Exemples (PowerShell, depuis ce dossier) :
    $env:NOTION_JETON = "<jeton de l'intégration>"
    python mettre_a_jour_notion.py                         # essai à blanc
    python mettre_a_jour_notion.py --appliquer             # écrit dans Notion
    python mettre_a_jour_notion.py --appliquer --page-suivi <id de page>
    python mettre_a_jour_notion.py --csv Backlog_ChantierSync_v1.csv --csv-sortie Backlog_maj.csv

Limite : la note est réécrite en texte simple ; une mise en forme (gras,
lien) présente dans « Arbitrage / notes » serait perdue sur les lignes
modifiées.
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any

API = "https://api.notion.com/v1"
VERSION_API = "2025-09-03"
# Source de données de la base « Backlog ChantierSync » (identifiant Notion).
SOURCE_BACKLOG = "de098dfc-c2b0-4009-a9b5-f0152fbf617d"

PROPRIETE_CODE = "Code"
PROPRIETE_STATUT = "Statut"
PROPRIETE_NOTES = "Arbitrage / notes"

# Rang de chaque statut : un statut n'est remplacé que par un statut de rang
# supérieur. « À arbitrer » et « À faire » sont au même niveau.
RANG_STATUT = {"À arbitrer": 0, "À faire": 0, "En cours": 1, "En revue": 2, "Terminé": 3}
LONGUEUR_MAX_TEXTE = 2000  # limite Notion par objet texte
PAUSE_SECONDES = 0.35  # rester sous ~3 requêtes par seconde


@dataclass(frozen=True)
class MiseAJour:
    code: str
    statut: str | None
    note: str


@dataclass(frozen=True)
class Changement:
    """Ce qui change pour une exigence ; ``None`` = inchangé."""

    code: str
    ancien_statut: str
    nouveau_statut: str | None
    nouvelles_notes: str | None


# --- Règles (pures, sans réseau) --------------------------------------------------------
def charger_suivi(chemin: Path) -> tuple[str, list[MiseAJour], dict[str, Any]]:
    donnees = json.loads(chemin.read_text(encoding="utf-8"))
    mises_a_jour = [
        MiseAJour(m["code"], m.get("statut"), m["note"]) for m in donnees["mises_a_jour"]
    ]
    for m in mises_a_jour:
        if m.statut is not None and m.statut not in RANG_STATUT:
            raise SystemExit(f"{m.code} : statut inconnu « {m.statut} ».")
    return donnees["date"], mises_a_jour, donnees["journal"]


def statut_retenu(actuel: str, cible: str | None) -> str | None:
    """Rend le statut à écrire, ou ``None`` s'il ne faut pas y toucher."""
    if cible is None or cible == actuel:
        return None
    if RANG_STATUT.get(cible, -1) <= RANG_STATUT.get(actuel, -1):
        return None
    return cible


def notes_completees(actuelles: str, date: str, note: str) -> str | None:
    """Ajoute la note datée en fin de notes, sauf si elle y est déjà."""
    ligne = f"{date} — {note}"
    if ligne in actuelles:
        return None
    return f"{actuelles.rstrip()}\n{ligne}" if actuelles.strip() else ligne


def calculer(
    etat: dict[str, tuple[str, str]], date: str, mises_a_jour: list[MiseAJour]
) -> tuple[list[Changement], list[str]]:
    """``etat`` : code -> (statut, notes). Rend les changements et les codes absents."""
    changements, absents = [], []
    for m in mises_a_jour:
        if m.code not in etat:
            absents.append(m.code)
            continue
        statut, notes = etat[m.code]
        changement = Changement(
            m.code, statut, statut_retenu(statut, m.statut), notes_completees(notes, date, m.note)
        )
        if changement.nouveau_statut or changement.nouvelles_notes:
            changements.append(changement)
    return changements, absents


def afficher(changements: list[Changement], absents: list[str]) -> None:
    for c in changements:
        statut = (
            f"{c.ancien_statut} -> {c.nouveau_statut}"
            if c.nouveau_statut
            else f"{c.ancien_statut} (inchangé)"
        )
        note = "note ajoutée" if c.nouvelles_notes else "note déjà présente"
        print(f"  {c.code:<10} {statut:<28} {note}")
    for code in absents:
        print(f"  {code:<10} ABSENT de la base : à vérifier")
    print(f"{len(changements)} exigence(s) à modifier, {len(absents)} absente(s).")


# --- Notion ---------------------------------------------------------------------------
class Notion:
    def __init__(self, jeton: str) -> None:
        self.jeton = jeton

    def requete(self, methode: str, chemin: str, corps: dict[str, Any] | None = None) -> Any:
        donnees = json.dumps(corps).encode("utf-8") if corps is not None else None
        demande = urllib.request.Request(
            f"{API}{chemin}",
            data=donnees,
            method=methode,
            headers={
                "Authorization": f"Bearer {self.jeton}",
                "Notion-Version": VERSION_API,
                "Content-Type": "application/json",
            },
        )
        for essai in range(4):
            try:
                with urllib.request.urlopen(demande, timeout=30) as reponse:
                    time.sleep(PAUSE_SECONDES)
                    return json.loads(reponse.read().decode("utf-8"))
            except urllib.error.HTTPError as erreur:
                if erreur.code == 429 and essai < 3:
                    time.sleep(float(erreur.headers.get("Retry-After", "1")))
                    continue
                detail = erreur.read().decode("utf-8", "replace")
                raise SystemExit(f"Notion a refusé {methode} {chemin} ({erreur.code}) : {detail}")
        raise SystemExit("Notion limite trop les requêtes ; réessayez plus tard.")

    def source_de_la_base(self, base: str) -> str:
        """Rend l'identifiant de la (première) source de données d'une base."""
        sources = self.requete("GET", f"/databases/{base}").get("data_sources") or []
        if not sources:
            raise SystemExit(f"La base {base} n'expose aucune source de données.")
        return str(sources[0]["id"])

    def lignes_backlog(self, source: str) -> dict[str, tuple[str, str, str]]:
        """Rend code -> (identifiant de page, statut, notes)."""
        lignes: dict[str, tuple[str, str, str]] = {}
        corps: dict[str, Any] = {"page_size": 100}
        while True:
            page = self.requete("POST", f"/data_sources/{source}/query", corps)
            for ligne in page["results"]:
                proprietes = ligne["properties"]
                code = texte_brut(proprietes.get(PROPRIETE_CODE))
                if code:
                    statut = (proprietes.get(PROPRIETE_STATUT, {}).get("select") or {}).get(
                        "name", ""
                    )
                    lignes[code.strip()] = (
                        ligne["id"],
                        statut,
                        texte_brut(proprietes.get(PROPRIETE_NOTES)),
                    )
            if not page.get("has_more"):
                return lignes
            corps["start_cursor"] = page["next_cursor"]

    def modifier_ligne(self, page_id: str, changement: Changement) -> None:
        proprietes: dict[str, Any] = {}
        if changement.nouveau_statut:
            proprietes[PROPRIETE_STATUT] = {"select": {"name": changement.nouveau_statut}}
        if changement.nouvelles_notes:
            proprietes[PROPRIETE_NOTES] = {"rich_text": en_texte_riche(changement.nouvelles_notes)}
        self.requete("PATCH", f"/pages/{page_id}", {"properties": proprietes})

    def ajouter_journal(self, page_id: str, journal: dict[str, Any], appliquer: bool) -> None:
        enfants = self.requete("GET", f"/blocks/{page_id}/children?page_size=100")
        titres = {
            texte_brut({"rich_text": bloc[bloc["type"]].get("rich_text", [])})
            for bloc in enfants["results"]
            if bloc["type"].startswith("heading_")
        }
        if journal["titre"] in titres:
            print(f"  page {page_id} : « {journal['titre']} » déjà présent.")
            return
        print(
            f"  page {page_id} : ajout de « {journal['titre']} » ({len(journal['points'])} points)."
        )
        if not appliquer:
            return
        blocs = [
            {"type": "heading_3", "heading_3": {"rich_text": en_texte_riche(journal["titre"])}}
        ]
        blocs += [
            {"type": "bulleted_list_item", "bulleted_list_item": {"rich_text": en_texte_riche(p)}}
            for p in journal["points"]
        ]
        self.requete("PATCH", f"/blocks/{page_id}/children", {"children": blocs})


def texte_brut(propriete: dict[str, Any] | None) -> str:
    """Texte d'une propriété texte ou titre de Notion."""
    if not propriete:
        return ""
    morceaux = propriete.get("rich_text") or propriete.get("title") or []
    return "".join(m.get("plain_text") or m.get("text", {}).get("content", "") for m in morceaux)


def en_texte_riche(texte: str) -> list[dict[str, Any]]:
    """Découpe un texte en objets de 2 000 caractères au plus (limite Notion)."""
    return [
        {"type": "text", "text": {"content": texte[i : i + LONGUEUR_MAX_TEXTE]}}
        for i in range(0, len(texte), LONGUEUR_MAX_TEXTE)
    ] or [{"type": "text", "text": {"content": ""}}]


# --- Backlog CSV ------------------------------------------------------------------------
def mettre_a_jour_csv(source: Path, sortie: Path, date: str, mises: list[MiseAJour]) -> None:
    with source.open(encoding="utf-8-sig", newline="") as fichier:
        lecteur = csv.DictReader(fichier)
        colonnes = list(lecteur.fieldnames or [])
        lignes = list(lecteur)
    etat = {ligne["Code"]: (ligne["Statut"], ligne[PROPRIETE_NOTES]) for ligne in lignes}
    changements, absents = calculer(etat, date, mises)
    afficher(changements, absents)
    par_code = {c.code: c for c in changements}
    for ligne in lignes:
        c = par_code.get(ligne["Code"])
        if c and c.nouveau_statut:
            ligne["Statut"] = c.nouveau_statut
        if c and c.nouvelles_notes:
            ligne[PROPRIETE_NOTES] = c.nouvelles_notes
    with sortie.open("w", encoding="utf-8-sig", newline="") as fichier:
        ecrivain = csv.DictWriter(fichier, fieldnames=colonnes)
        ecrivain.writeheader()
        ecrivain.writerows(lignes)
    print(f"Backlog CSV écrit : {sortie}")


# --- Programme --------------------------------------------------------------------------
def main() -> None:
    parseur = argparse.ArgumentParser(description=(__doc__ or "").split("\n\n")[0])
    parseur.add_argument("--appliquer", action="store_true", help="écrire dans Notion")
    parseur.add_argument("--suivi", type=Path, default=Path(__file__).with_name("suivi.json"))
    parseur.add_argument(
        "--source", default=os.environ.get("NOTION_SOURCE_BACKLOG", SOURCE_BACKLOG)
    )
    parseur.add_argument("--base", help="identifiant de la base (remplace --source)")
    parseur.add_argument(
        "--page-suivi", action="append", default=[], help="page où ajouter le journal"
    )
    parseur.add_argument("--csv", type=Path, help="export CSV du backlog à mettre à jour")
    parseur.add_argument(
        "--csv-sortie", type=Path, help="fichier CSV produit (défaut : écrase --csv)"
    )
    arguments = parseur.parse_args()

    date, mises_a_jour, journal = charger_suivi(arguments.suivi)

    if arguments.csv:
        mettre_a_jour_csv(arguments.csv, arguments.csv_sortie or arguments.csv, date, mises_a_jour)
        return

    jeton = os.environ.get("NOTION_JETON")
    if not jeton:
        raise SystemExit("Renseignez NOTION_JETON (jeton de l'intégration Notion).")
    notion = Notion(jeton)

    print(
        f"Backlog : lecture de la base ({'écriture' if arguments.appliquer else 'essai à blanc'})."
    )
    source = notion.source_de_la_base(arguments.base) if arguments.base else arguments.source
    lignes = notion.lignes_backlog(source)
    etat = {code: (statut, notes) for code, (_, statut, notes) in lignes.items()}
    changements, absents = calculer(etat, date, mises_a_jour)
    afficher(changements, absents)
    if arguments.appliquer:
        for c in changements:
            notion.modifier_ligne(lignes[c.code][0], c)
        print("Backlog mis à jour.")

    for page_id in arguments.page_suivi:
        notion.ajouter_journal(page_id, journal, arguments.appliquer)

    if not arguments.appliquer:
        print("Essai à blanc : rien n'a été écrit. Relancez avec --appliquer.")


if __name__ == "__main__":
    main()
