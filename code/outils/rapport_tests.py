"""Rapport de tests de ChantierSync, régénéré après chaque exécution.

Chaque outil écrit son propre résultat dans ``code/rapports/`` à chaque
lancement (configuré dans le projet, rien à ajouter à la commande) :

    backend/tests.xml        pytest (JUnit)            ← python -m pytest
    backend/couverture.json  couverture (coverage.py)  ← python -m pytest --cov
    web/unitaires.xml        Vitest (JUnit)            ← npm test
    web/e2e.xml              Playwright (JUnit)        ← npm run test:e2e
    mobile/tests.json        flutter test (JSON)       ← outils/tester_tout.ps1
    controles.json           tous les contrôles        ← outils/tester_tout.ps1

Ce script les rassemble en une page (``rapports/index.html``), un résumé
lisible dans l'éditeur (``rapports/RAPPORT.md``) et un historique
(``rapports/historique.csv``, une ligne par nouvelle exécution d'une suite).
Il est appelé automatiquement par pytest, par ``npm test`` / ``npm run
test:e2e`` et par ``tester_tout.ps1`` ; on peut aussi le lancer seul :

    python outils/rapport_tests.py

Bibliothèque standard uniquement : il tourne avec n'importe quel Python 3.10+.
"""

from __future__ import annotations

import csv
import html
import json
import sys
import xml.etree.ElementTree as ET  # nosec B405
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any

RACINE_CODE = Path(__file__).resolve().parent.parent
RAPPORTS = RACINE_CODE / "rapports"
LONGUEUR_MESSAGE = 300
LIGNES_HISTORIQUE_AFFICHEES = 15
SEUIL_COUVERTURE = 80.0


@dataclass(frozen=True)
class Suite:
    """Une suite de tests et le fichier de résultat qu'elle laisse."""

    code: str
    libelle: str
    fichier: str
    format: str  # « junit » ou « dart »
    detail: str = ""  # page de détail (relative à rapports/), facultative


SUITES = (
    Suite(
        "backend",
        "Serveur — pytest",
        "backend/tests.xml",
        "junit",
        "backend/couverture/index.html",
    ),
    Suite(
        "web-unitaires", "Web — tests unitaires (Vitest)", "web/unitaires.xml", "junit"
    ),
    Suite(
        "web-e2e",
        "Web — bout en bout (Playwright)",
        "web/e2e.xml",
        "junit",
        "web/e2e/index.html",
    ),
    Suite("mobile", "Mobile — flutter test", "mobile/tests.json", "dart"),
)


@dataclass(frozen=True)
class Echec:
    nom: str
    message: str


@dataclass(frozen=True)
class Bilan:
    """Résultat de la dernière exécution d'une suite."""

    total: int = 0
    reussis: int = 0
    echecs: int = 0
    ignores: int = 0
    duree_s: float = 0.0
    date: datetime | None = None
    detail_echecs: tuple[Echec, ...] = field(default_factory=tuple)

    @property
    def present(self) -> bool:
        return self.date is not None

    @property
    def statut(self) -> str:
        if not self.present:
            return "jamais lancé"
        return "échec" if self.echecs else "réussi"


def _court(texte: str | None) -> str:
    ligne = " ".join((texte or "").split())
    return ligne[:LONGUEUR_MESSAGE] + ("…" if len(ligne) > LONGUEUR_MESSAGE else "")


def _date_fichier(chemin: Path) -> datetime:
    return datetime.fromtimestamp(chemin.stat().st_mtime)


def lire_junit(chemin: Path) -> Bilan:
    """Lit un rapport JUnit (pytest, Vitest, Playwright)."""
    # Fichier produit localement par nos propres outils de test, jamais reçu.
    racine = ET.parse(chemin).getroot()  # noqa: S314  # nosec B314
    reussis = echecs = ignores = 0
    duree = 0.0
    details: list[Echec] = []
    for cas in racine.iter("testcase"):
        duree += float(cas.get("time") or 0)
        probleme = cas.find("failure")
        if probleme is None:
            probleme = cas.find("error")
        if probleme is not None:
            echecs += 1
            nom = " › ".join(filter(None, (cas.get("classname"), cas.get("name"))))
            details.append(Echec(nom, _court(probleme.get("message") or probleme.text)))
        elif cas.find("skipped") is not None:
            ignores += 1
        else:
            reussis += 1
    total = reussis + echecs + ignores
    return Bilan(
        total, reussis, echecs, ignores, duree, _date_fichier(chemin), tuple(details)
    )


def lire_dart(chemin: Path) -> Bilan:
    """Lit le rapport JSON de ``flutter test --file-reporter json:…``."""
    noms: dict[int, str] = {}
    erreurs: dict[int, str] = {}
    reussis = echecs = ignores = 0
    duree = 0.0
    details: list[Echec] = []
    for ligne in chemin.read_text(encoding="utf-8").splitlines():
        if not ligne.strip():
            continue
        evenement: dict[str, Any] = json.loads(ligne)
        genre = evenement.get("type")
        if genre == "testStart":
            noms[evenement["test"]["id"]] = evenement["test"].get("name", "")
        elif genre == "error":
            erreurs.setdefault(evenement["testID"], _court(evenement.get("error")))
        elif genre == "testDone" and not evenement.get("hidden"):
            if evenement.get("skipped"):
                ignores += 1
            elif evenement.get("result") == "success":
                reussis += 1
            else:
                echecs += 1
                ident = evenement["testID"]
                details.append(
                    Echec(noms.get(ident, str(ident)), erreurs.get(ident, ""))
                )
        elif genre == "done":
            duree = float(evenement.get("time", 0)) / 1000
    total = reussis + echecs + ignores
    return Bilan(
        total, reussis, echecs, ignores, duree, _date_fichier(chemin), tuple(details)
    )


def lire_suite(dossier: Path, suite: Suite) -> Bilan:
    """Bilan d'une suite ; un rapport illisible compte comme un échec, jamais en silence."""
    chemin = dossier / suite.fichier
    if not chemin.is_file():
        return Bilan()
    try:
        return lire_junit(chemin) if suite.format == "junit" else lire_dart(chemin)
    except (ET.ParseError, json.JSONDecodeError, KeyError, ValueError) as erreur:
        echec = Echec("lecture du rapport", _court(str(erreur)))
        return Bilan(1, 0, 1, 0, 0.0, _date_fichier(chemin), (echec,))


def lire_couverture(dossier: Path) -> float | None:
    chemin = dossier / "backend" / "couverture.json"
    if not chemin.is_file():
        return None
    donnees = json.loads(chemin.read_text(encoding="utf-8"))
    return float(donnees["totals"]["percent_covered"])


def lire_controles(dossier: Path) -> list[dict[str, Any]]:
    """Contrôles enregistrés par tester_tout.ps1 (PowerShell écrit un BOM)."""
    chemin = dossier / "controles.json"
    if not chemin.is_file():
        return []
    donnees = json.loads(chemin.read_text(encoding="utf-8-sig"))
    return donnees if isinstance(donnees, list) else [donnees]


def mettre_a_jour_historique(
    dossier: Path, bilans: dict[str, Bilan]
) -> list[list[str]]:
    """Ajoute une ligne par suite dont l'exécution est nouvelle ; rend l'historique."""
    chemin = dossier / "historique.csv"
    entete = ["date", "suite", "total", "reussis", "echecs", "ignores", "duree_s"]
    lignes: list[list[str]] = []
    if chemin.is_file():
        with chemin.open(encoding="utf-8", newline="") as fichier:
            lignes = list(csv.reader(fichier))[1:]
    deja = {(ligne[0], ligne[1]) for ligne in lignes if len(ligne) >= 2}
    for code, bilan in bilans.items():
        if bilan.date is None:
            continue
        date = bilan.date.isoformat(timespec="seconds")
        if (date, code) not in deja:
            lignes.append(
                [
                    date,
                    code,
                    str(bilan.total),
                    str(bilan.reussis),
                    str(bilan.echecs),
                    str(bilan.ignores),
                    f"{bilan.duree_s:.1f}",
                ]
            )
    lignes.sort(key=lambda ligne: ligne[0])
    with chemin.open("w", encoding="utf-8", newline="") as fichier:
        ecrivain = csv.writer(fichier)
        ecrivain.writerow(entete)
        ecrivain.writerows(lignes)
    return lignes


def verdict(bilans: dict[str, Bilan], controles: list[dict[str, Any]]) -> str:
    """« échec » dès qu'une suite ou un contrôle échoue."""
    if any(b.echecs for b in bilans.values()) or any(
        c.get("statut") == "echec" for c in controles
    ):
        return "échec"
    if any(b.present for b in bilans.values()) or controles:
        return "réussi"
    return "aucune exécution"


def _date(date: datetime | None) -> str:
    return date.strftime("%d/%m/%Y %H:%M") if date else "—"


# Le statut est toujours écrit en toutes lettres avec un symbole : jamais la
# couleur seule (lisible en impression et pour les daltoniens).
LIBELLES = {"reussi": "réussi", "echec": "échec", "ignore": "ignoré"}
SYMBOLES = {
    "réussi": "✔",
    "échec": "✘",
    "jamais lancé": "○",
    "reussi": "✔",
    "echec": "✘",
    "ignore": "–",
}


@dataclass(frozen=True)
class Donnees:
    """Tout ce que le rapport affiche."""

    bilans: dict[str, Bilan]
    couverture: float | None
    controles: list[dict[str, Any]]
    historique: list[list[str]]
    maintenant: datetime

    @property
    def echecs(self) -> list[tuple[Suite, Echec]]:
        return [(s, e) for s in SUITES for e in self.bilans[s.code].detail_echecs]


def ecrire_markdown(dossier: Path, d: Donnees) -> None:
    lignes = [
        "# Rapport de tests — ChantierSync",
        "",
        f"Généré le {_date(d.maintenant)} · verdict : **{verdict(d.bilans, d.controles)}**",
        "",
        "| Suite | Statut | Total | Réussis | Échecs | Ignorés | Durée | Dernière exécution |",
        "| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |",
    ]
    for suite in SUITES:
        b = d.bilans[suite.code]
        lignes.append(
            f"| {suite.libelle} | {SYMBOLES[b.statut]} {b.statut} | {b.total} | {b.reussis} | "
            f"{b.echecs} | {b.ignores} | {b.duree_s:.1f} s | {_date(b.date)} |"
        )
    if d.couverture is not None:
        lignes += [
            "",
            f"Couverture du serveur : **{d.couverture:.2f} %** (seuil bloquant : 80 %).",
        ]
    if d.controles:
        lignes += [
            "",
            "## Contrôles",
            "",
            "| Partie | Contrôle | Statut | Durée |",
            "| --- | --- | --- | ---: |",
        ]
        for c in d.controles:
            statut = str(c.get("statut", ""))
            libelle = LIBELLES.get(statut, statut)
            lignes.append(
                f"| {c.get('partie', '')} | {c.get('nom', '')} | {SYMBOLES.get(statut, '')} {libelle} | "
                f"{float(c.get('duree_s', 0)):.1f} s |"
            )
    if d.echecs:
        lignes += ["", "## Échecs", ""]
        lignes += [f"- **{s.libelle}** — `{e.nom}` : {e.message}" for s, e in d.echecs]
    lignes += [
        "",
        "## Historique récent",
        "",
        "| Date | Suite | Total | Échecs |",
        "| --- | --- | ---: | ---: |",
    ]
    recents = d.historique[-LIGNES_HISTORIQUE_AFFICHEES:][::-1]
    lignes += [
        f"| {ligne[0]} | {ligne[1]} | {ligne[2]} | {ligne[4]} |" for ligne in recents
    ]
    (dossier / "RAPPORT.md").write_text("\n".join(lignes) + "\n", encoding="utf-8")


STYLE = """
:root{color-scheme:light dark;--fond:#f6f7f9;--carte:#fff;--texte:#1b2430;--doux:#5b6675;--trait:#dde2e8;
--ok:#2e7d32;--ko:#c0392b;--neutre:#6b7280;--marine:#002e5e}
@media (prefers-color-scheme:dark){:root{--fond:#0f1720;--carte:#17212c;--texte:#e6ebf1;--doux:#9aa7b6;
--trait:#2a3644;--ok:#66bb6a;--ko:#ef6b5b;--neutre:#9ca3af;--marine:#8ec5ff}}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,sans-serif;background:var(--fond);color:var(--texte)}
main{max-width:1100px;margin:0 auto;padding:32px 20px}h1{margin:0 0 4px;color:var(--marine)}
h2{margin:32px 0 12px;font-size:18px}.meta{color:var(--doux);margin:0 0 20px}
.verdict{display:inline-block;padding:2px 12px;border-radius:999px;font-weight:600;border:1px solid currentColor}
.ok{color:var(--ok)}.ko{color:var(--ko)}.neutre{color:var(--neutre)}
td.ok,td.ko,td.neutre,td.n{white-space:nowrap}
.carte{background:var(--carte);border:1px solid var(--trait);border-radius:10px;overflow-x:auto}
table{width:100%;border-collapse:collapse}th,td{padding:9px 12px;text-align:left;
border-bottom:1px solid var(--trait);vertical-align:top}
th{font-size:13px;color:var(--doux);font-weight:600}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
tr:last-child td{border-bottom:0}a{color:var(--marine)}code{font-size:13px;overflow-wrap:anywhere}
"""
CLASSES = {"réussi": "ok", "reussi": "ok", "échec": "ko", "echec": "ko"}


def _td(valeur: object, classe: str = "") -> str:
    attribut = f' class="{classe}"' if classe else ""
    return f"<td{attribut}>{html.escape(str(valeur))}</td>"


def _statut(statut: str) -> str:
    classe = CLASSES.get(statut, "neutre")
    return f'<td class="{classe}">{SYMBOLES.get(statut, "")} {html.escape(LIBELLES.get(statut, statut))}</td>'


COLONNES_CHIFFREES = {"Total", "Réussis", "Échecs", "Ignorés", "Durée"}


def _tableau(entetes: list[str], lignes: list[str]) -> str:
    tete = "".join(
        (
            f"<th class='n'>{html.escape(e)}</th>"
            if e in COLONNES_CHIFFREES
            else f"<th>{html.escape(e)}</th>"
        )
        for e in entetes
    )
    corps = "".join(f"<tr>{ligne}</tr>" for ligne in lignes)
    return f"<div class='carte'><table><thead><tr>{tete}</tr></thead><tbody>{corps}</tbody></table></div>"


def _section_suites(dossier: Path, d: Donnees) -> str:
    lignes = []
    for suite in SUITES:
        b = d.bilans[suite.code]
        lien = "—"
        if suite.detail and (dossier / suite.detail).is_file():
            lien = f"<a href='{html.escape(suite.detail)}'>ouvrir</a>"
        lignes.append(
            _td(suite.libelle)
            + _statut(b.statut)
            + _td(b.total, "n")
            + _td(b.reussis, "n")
            + _td(b.echecs, "n")
            + _td(b.ignores, "n")
            + _td(f"{b.duree_s:.1f} s", "n")
            + _td(_date(b.date))
            + f"<td>{lien}</td>"
        )
    entetes = [
        "Suite",
        "Statut",
        "Total",
        "Réussis",
        "Échecs",
        "Ignorés",
        "Durée",
        "Dernière exécution",
        "Détail",
    ]
    section = "<h2>Suites de tests</h2>" + _tableau(entetes, lignes)
    if d.couverture is not None:
        classe = "ok" if d.couverture >= SEUIL_COUVERTURE else "ko"
        section += (
            f"<p>Couverture du serveur : <strong class='{classe}'>{d.couverture:.2f} %</strong> "
            "(seuil bloquant : 80 %).</p>"
        )
    return section


def _section_controles(d: Donnees) -> str:
    if not d.controles:
        return ""
    lignes = [
        _td(c.get("partie", ""))
        + _td(c.get("nom", ""))
        + _statut(str(c.get("statut", "")))
        + _td(f"{float(c.get('duree_s', 0)):.1f} s", "n")
        for c in d.controles
    ]
    return "<h2>Contrôles (tester_tout.ps1)</h2>" + _tableau(
        ["Partie", "Contrôle", "Statut", "Durée"], lignes
    )


def _section_echecs(d: Donnees) -> str:
    if not d.echecs:
        return ""
    lignes = [
        _td(s.libelle) + f"<td><code>{html.escape(e.nom)}</code></td>" + _td(e.message)
        for s, e in d.echecs
    ]
    return "<h2>Échecs</h2>" + _tableau(["Suite", "Test", "Message"], lignes)


def _section_historique(d: Donnees) -> str:
    lignes = []
    for ligne in d.historique[-LIGNES_HISTORIQUE_AFFICHEES:][::-1]:
        classe = "n ko" if ligne[4] != "0" else "n ok"
        lignes.append(
            _td(_date(datetime.fromisoformat(ligne[0])))
            + _td(ligne[1])
            + _td(ligne[2], "n")
            + _td(ligne[4], classe)
            + _td(f"{ligne[6]} s", "n")
        )
    return "<h2>Historique récent</h2>" + _tableau(
        ["Date", "Suite", "Total", "Échecs", "Durée"], lignes
    )


def ecrire_html(dossier: Path, d: Donnees) -> Path:
    etat = verdict(d.bilans, d.controles)
    page = (
        "<!DOCTYPE html><html lang='fr'><head><meta charset='utf-8'>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
        f"<title>Rapport de tests — ChantierSync</title><style>{STYLE}</style></head><body><main>"
        "<h1>Rapport de tests — ChantierSync</h1>"
        f"<p class='meta'>Généré le {_date(d.maintenant)} · verdict : "
        f"<span class='verdict {CLASSES.get(etat, 'neutre')}'>{SYMBOLES.get(etat, '○')} {etat}</span></p>"
        + _section_suites(dossier, d)
        + _section_controles(d)
        + _section_echecs(d)
        + _section_historique(d)
        + "</main></body></html>"
    )
    chemin = dossier / "index.html"
    chemin.write_text(page, encoding="utf-8")
    return chemin


def generer(dossier: Path = RAPPORTS) -> Path:
    """Relit tous les résultats présents et réécrit le rapport ; rend la page HTML."""
    dossier.mkdir(parents=True, exist_ok=True)
    bilans = {suite.code: lire_suite(dossier, suite) for suite in SUITES}
    donnees = Donnees(
        bilans=bilans,
        couverture=lire_couverture(dossier),
        controles=lire_controles(dossier),
        historique=mettre_a_jour_historique(dossier, bilans),
        maintenant=datetime.now(),
    )
    ecrire_markdown(dossier, donnees)
    return ecrire_html(dossier, donnees)


if __name__ == "__main__":
    page = generer(Path(sys.argv[1]) if len(sys.argv) > 1 else RAPPORTS)
    print(f"Rapport de tests : {page}")
