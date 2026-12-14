"""Sauvegarde chiffrée et restauration (EF-ADM-01, Q-BG).

``pg_dump`` et ``pg_restore`` sont remplacés par des doublures : ces tests
vérifient le chiffrement, la conservation et les garde-fous, partout. La
restauration réelle (54 tables comparées) est un essai manuel documenté.
"""

import subprocess
from io import StringIO
from pathlib import Path
from typing import Any

import pytest
from cryptography.fernet import Fernet
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import override_settings

from socle import sauvegarde, traitements
from socle.models import STATUT_ECHEC, STATUT_REUSSI

CONTENU = b"PGDMP export factice"


class _Outils:
    """Doublure de subprocess.run : pg_dump écrit un export factice,
    pg_restore mémorise ce qu'il a reçu."""

    def __init__(self, code_retour: int = 0) -> None:
        self.code_retour = code_retour
        self.restaure: bytes | None = None
        self.environnement: dict[str, str] = {}

    def __call__(self, commande: list[str], **options: Any) -> subprocess.CompletedProcess[bytes]:
        self.environnement = options["env"]
        if "--file" in commande:
            Path(commande[commande.index("--file") + 1]).write_bytes(CONTENU)
        else:
            self.restaure = Path(commande[-1]).read_bytes()
        return subprocess.CompletedProcess(commande, self.code_retour, b"", b"erreur de l'outil")


@pytest.fixture
def outils(monkeypatch: pytest.MonkeyPatch) -> _Outils:
    doublure = _Outils()
    monkeypatch.setattr(sauvegarde.subprocess, "run", doublure)
    return doublure


@pytest.fixture
def reglages(tmp_path: Path) -> Any:
    with override_settings(
        SAUVEGARDE_CLE=Fernet.generate_key().decode(),
        SAUVEGARDE_DOSSIER=str(tmp_path),
        SAUVEGARDE_CONSERVATION=2,
    ):
        yield tmp_path


def test_la_sauvegarde_est_chiffree_et_se_restaure(outils: _Outils, reglages: Path) -> None:
    fichier = sauvegarde.sauvegarder()
    assert fichier.parent == reglages
    assert CONTENU not in fichier.read_bytes()  # rien de lisible sur disque
    assert outils.environnement["PGPASSWORD"] == str(settings.DATABASES["migration"]["PASSWORD"])
    sauvegarde.restaurer(fichier, "chantiersync_restauration")
    assert outils.restaure == CONTENU


def test_seules_les_plus_recentes_sont_gardees(outils: _Outils, reglages: Path) -> None:
    for jour in ("20260101", "20260102", "20260103"):
        (reglages / f"{sauvegarde.PREFIXE}{jour}-000000{sauvegarde.SUFFIXE}").write_bytes(b"x")
    sauvegarde.sauvegarder()
    restants = sorted(p.name for p in reglages.glob(f"*{sauvegarde.SUFFIXE}"))
    assert len(restants) == 2
    assert not any("20260101" in nom or "20260102" in nom for nom in restants)


def test_sans_cle_rien_ne_se_sauvegarde(outils: _Outils, tmp_path: Path) -> None:
    with override_settings(SAUVEGARDE_CLE="", SAUVEGARDE_DOSSIER=str(tmp_path)):
        with pytest.raises(sauvegarde.ErreurSauvegarde, match="SAUVEGARDE_CLE"):
            sauvegarde.sauvegarder()


def test_une_autre_cle_ne_dechiffre_pas(outils: _Outils, reglages: Path) -> None:
    fichier = sauvegarde.sauvegarder()
    with override_settings(SAUVEGARDE_CLE=Fernet.generate_key().decode()):
        with pytest.raises(sauvegarde.ErreurSauvegarde, match="ne se déchiffre pas"):
            sauvegarde.restaurer(fichier, "chantiersync_restauration")


def test_la_base_principale_n_est_pas_ecrasee_sans_le_demander(
    outils: _Outils, reglages: Path
) -> None:
    fichier = sauvegarde.sauvegarder()
    principale = str(settings.DATABASES["default"]["NAME"])
    with pytest.raises(sauvegarde.ErreurSauvegarde, match="base principale"):
        sauvegarde.restaurer(fichier, principale)
    sauvegarde.restaurer(fichier, principale, ecraser_principale=True)
    assert outils.restaure == CONTENU


def test_un_echec_de_l_outil_est_lisible_et_sans_secret(
    monkeypatch: pytest.MonkeyPatch, reglages: Path
) -> None:
    monkeypatch.setattr(sauvegarde.subprocess, "run", _Outils(code_retour=1))
    with pytest.raises(sauvegarde.ErreurSauvegarde) as erreur:
        sauvegarde.sauvegarder()
    message = str(erreur.value)
    assert message.startswith("pg_dump a échoué")
    mot_de_passe = str(settings.DATABASES["migration"]["PASSWORD"])
    assert not mot_de_passe or mot_de_passe not in message


# --- Commandes d'exploitation « sauvegarder » et « restaurer » -------------
# Les opérations elles-mêmes sont testées ci-dessus ; ici, seule la réaction
# des commandes à chaque issue (doublures, aucune base touchée).


class _Execution:
    def __init__(self, statut: str, detail: str) -> None:
        self.statut = statut
        self.detail = detail


def _executer_avec(monkeypatch: pytest.MonkeyPatch, resultat: Any) -> None:
    def doublure(nom: str, fonction: Any = None) -> Any:
        assert nom == "sauvegarder_base"
        if isinstance(resultat, Exception):
            raise resultat
        return resultat

    monkeypatch.setattr(traitements, "executer", doublure)


def test_sauvegarder_affiche_le_compte_rendu(monkeypatch: pytest.MonkeyPatch) -> None:
    _executer_avec(monkeypatch, _Execution(STATUT_REUSSI, "Sauvegarde écrite."))
    sortie = StringIO()
    call_command("sauvegarder", stdout=sortie)
    assert "Sauvegarde écrite." in sortie.getvalue()


def test_sauvegarder_signale_un_echec(monkeypatch: pytest.MonkeyPatch) -> None:
    _executer_avec(monkeypatch, _Execution(STATUT_ECHEC, "pg_dump introuvable"))
    with pytest.raises(CommandError, match="pg_dump introuvable"):
        call_command("sauvegarder")


def test_sauvegarder_refuse_un_second_passage(monkeypatch: pytest.MonkeyPatch) -> None:
    _executer_avec(monkeypatch, traitements.TraitementDejaEnCours("déjà en cours"))
    with pytest.raises(CommandError, match="déjà en cours"):
        call_command("sauvegarder")


@pytest.fixture
def restauration(monkeypatch: pytest.MonkeyPatch) -> dict[str, Any]:
    """Doublures de restaurer/comparer ; mémorise les arguments reçus."""
    etat: dict[str, Any] = {"ecarts": [], "erreur": None}

    def restaurer(fichier: Path, base: str, ecraser: bool = False) -> None:
        if etat["erreur"]:
            raise sauvegarde.ErreurSauvegarde(etat["erreur"])
        etat["appel"] = (fichier, base, ecraser)

    monkeypatch.setattr(sauvegarde, "restaurer", restaurer)
    monkeypatch.setattr(sauvegarde, "comparer", lambda base: (54, etat["ecarts"]))
    return etat


def test_restaurer_sans_ecart(restauration: dict[str, Any]) -> None:
    sortie = StringIO()
    call_command("restaurer", "--fichier", "s.dump.chiffre", "--base", "essai", stdout=sortie)
    assert restauration["appel"] == (Path("s.dump.chiffre"), "essai", False)
    assert "54 tables, aucun écart" in sortie.getvalue()


def test_restaurer_signale_chaque_ecart(restauration: dict[str, Any]) -> None:
    restauration["ecarts"] = [sauvegarde.Ecart("article", 12, 11)]
    sortie = StringIO()
    with pytest.raises(CommandError, match="1 table"):
        call_command("restaurer", "--fichier", "s", "--base", "essai", stdout=sortie)
    assert "Écart sur article : 12" in sortie.getvalue()


def test_restaurer_sans_comparaison(restauration: dict[str, Any]) -> None:
    restauration["ecarts"] = [sauvegarde.Ecart("article", 12, 11)]
    sortie = StringIO()
    call_command(
        "restaurer", "--fichier", "s", "--base", "essai", "--sans-comparaison", stdout=sortie
    )
    assert "Écart" not in sortie.getvalue()


def test_restaurer_transmet_l_accord_d_ecraser(restauration: dict[str, Any]) -> None:
    call_command(
        "restaurer",
        "--fichier",
        "s",
        "--base",
        "principale",
        "--ecraser-la-base-principale",
        "--sans-comparaison",
        stdout=StringIO(),
    )
    assert restauration["appel"][2] is True


def test_restaurer_rend_l_erreur_lisible(restauration: dict[str, Any]) -> None:
    restauration["erreur"] = "Clé de sauvegarde invalide."
    with pytest.raises(CommandError, match="Clé de sauvegarde invalide"):
        call_command("restaurer", "--fichier", "s", "--base", "essai")
