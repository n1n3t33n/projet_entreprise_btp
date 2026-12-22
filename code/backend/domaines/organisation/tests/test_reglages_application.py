"""Réglages de l'application : droits, bornes, retour à la valeur du serveur,
journal d'audit et effet réel sur les fonctions réglées."""

from collections.abc import Callable
from datetime import timedelta
from typing import Any

import pytest
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from domaines.identite.authentification import TYPE_MOBILE, TYPE_WEB, duree_validite
from domaines.identite.models import JournalAudit
from domaines.organisation.models import ParametreApplication
from socle import reglages_application

pytestmark = pytest.mark.django_db

URL = "/api/parametrage/application"
Client = Callable[..., APIClient]


@pytest.fixture
def regler(
    client_authentifie: Client, django_capture_on_commit_callbacks: Any
) -> Callable[[str, Any], Any]:
    """Change un réglage par l'API et joue ce qui suit la validation de la
    transaction (le vidage du cache)."""
    client = client_authentifie()

    def agir(cle: str, valeur: Any) -> Any:
        with django_capture_on_commit_callbacks(execute=True):
            return client.put(f"{URL}/{cle}", {"valeur": valeur}, format="json")

    return agir


# --- Catalogue ------------------------------------------------------------------
def test_la_table_et_les_valeurs_par_defaut_ont_les_memes_cles() -> None:
    cles = set(ParametreApplication.objects.values_list("cle", flat=True))
    assert cles == set(reglages_application.DEFAUTS)
    assert reglages_application.SANS_EFFET <= cles
    assert set(reglages_application.POUR_LES_APPLICATIONS) <= cles


def test_les_valeurs_par_defaut_respectent_les_bornes() -> None:
    for reglage in ParametreApplication.objects.exclude(valeur_min=None):
        valeur = int(reglages_application.DEFAUTS[reglage.cle]())
        assert reglage.valeur_min is not None and reglage.valeur_max is not None
        assert reglage.valeur_min <= valeur <= reglage.valeur_max, reglage.cle


# --- Droits ---------------------------------------------------------------------
@pytest.mark.parametrize("chemin", [URL, f"{URL}/valeurs"])
def test_sans_jeton_les_reglages_sont_refuses(client_api: APIClient, chemin: str) -> None:
    assert client_api.get(chemin).status_code == 401


def test_seul_l_administrateur_lit_et_change_les_reglages(client_authentifie: Client) -> None:
    client = client_authentifie("RESPONSABLE_TECHNIQUE")
    assert client.get(URL).status_code == 403
    reponse = client.put(f"{URL}/session_web_h", {"valeur": "4"}, format="json")
    assert reponse.status_code == 403
    assert ParametreApplication.objects.get(cle="session_web_h").valeur is None


def test_tout_compte_lit_les_valeurs_utiles_a_son_application(client_authentifie: Client) -> None:
    valeurs = client_authentifie("ACQUEREUR").get(f"{URL}/valeurs").json()
    assert set(valeurs) == set(reglages_application.POUR_LES_APPLICATIONS)
    assert valeurs["message_bref_s"] == "5"
    assert valeurs["verrou_mobile_j"] == "14"
    # La limite de tentatives renseignerait un attaquant : elle ne sort pas.
    assert "tentatives_connexion_min" not in valeurs


# --- Lecture et écriture --------------------------------------------------------
def test_la_liste_decrit_chaque_reglage(client_authentifie: Client) -> None:
    lignes = {ligne["cle"]: ligne for ligne in client_authentifie().get(URL).json()}
    assert len(lignes) == 14
    # Organisation du travail (2026-12-22) : plusieurs chefs permis par défaut.
    assert lignes["plusieurs_chefs_equipe"]["famille"] == "ORGANISATION"
    assert lignes["plusieurs_chefs_equipe"]["valeur"] == "true"
    assert lignes["session_web_h"] == {
        "cle": "session_web_h",
        "famille": "SESSIONS",
        "type_valeur": "ENTIER",
        "valeur": "8",
        "valeur_defaut": "8",
        "personnalise": False,
        "valeur_min": "1.000",
        "valeur_max": "24.000",
        "unite": "h",
        "libelle": "Durée d'une session web",
        "sans_effet": False,
    }
    # Le poste de pilotage actualise sa cloche à ce rythme (F-15) ; le
    # mobile se synchronise seul à l'intervalle réglé (F-14).
    assert lignes["compteur_notifications_s"]["sans_effet"] is False
    assert lignes["synchro_auto_mobile_min"]["sans_effet"] is False


def test_une_modification_est_appliquee_et_inscrite_au_journal(regler: Any) -> None:
    reponse = regler("lignes_par_page", " 025 ")
    assert reponse.status_code == 200
    assert (reponse.json()["valeur"], reponse.json()["personnalise"]) == ("25", True)
    assert reglages_application.entier("lignes_par_page") == 25
    entree = JournalAudit.objects.get(action="MODIFICATION_REGLAGE")
    assert (entree.type_objet, entree.id_objet) == ("parametre_application", "lignes_par_page")


def test_null_revient_a_la_valeur_du_serveur(regler: Any) -> None:
    regler("lignes_par_page", "25")
    reponse = regler("lignes_par_page", None)
    assert (reponse.json()["valeur"], reponse.json()["personnalise"]) == ("12", False)
    assert reglages_application.entier("lignes_par_page") == 12


@pytest.mark.parametrize(
    ("cle", "valeur"),
    [
        ("session_web_h", "0"),
        ("session_web_h", "25"),
        ("session_web_h", "huit"),
        ("session_web_h", "1.5"),
        ("session_web_h", ""),
        ("escalade_active", "oui"),
    ],
)
def test_une_valeur_hors_bornes_ou_du_mauvais_type_est_refusee(
    regler: Any, cle: str, valeur: str
) -> None:
    reponse = regler(cle, valeur)
    assert reponse.status_code == 400
    assert "valeur" in reponse.json()["details"]
    assert ParametreApplication.objects.get(cle=cle).valeur is None
    assert not JournalAudit.objects.filter(action="MODIFICATION_REGLAGE").exists()


def test_un_booleen_est_normalise(regler: Any) -> None:
    assert regler("escalade_active", "TRUE").json()["valeur"] == "true"


def test_une_cle_inconnue_est_introuvable(regler: Any) -> None:
    assert regler("inconnue", "1").status_code == 404


# --- Effet sur les fonctions réglées ---------------------------------------------
@override_settings(JETON_DUREE_WEB_HEURES=6)
def test_le_reglage_du_serveur_vaut_tant_que_rien_n_est_saisi(regler: Any) -> None:
    assert duree_validite(TYPE_WEB) == timedelta(hours=6)
    regler("session_web_h", "2")
    assert duree_validite(TYPE_WEB) == timedelta(hours=2)


def test_le_verrou_mobile_suit_le_reglage(regler: Any) -> None:
    regler("verrou_mobile_j", "7")
    assert duree_validite(TYPE_MOBILE) == timedelta(days=7)


def test_la_limite_de_tentatives_suit_le_reglage(
    regler: Any, client_api: APIClient, fabrique_utilisateur: Callable[..., Any]
) -> None:
    regler("tentatives_connexion_min", "3")
    fabrique_utilisateur(identifiant="cible")
    corps = {"identifiant": "cible", "mot_de_passe": "faux"}
    codes = [
        client_api.post("/api/auth/connexion", corps, format="json").status_code for _ in range(4)
    ]
    assert codes[-1] == 429
    assert 429 not in codes[:3]


def test_la_purge_des_notifications_suit_le_reglage(
    regler: Any, fabrique_utilisateur: Callable[..., Any]
) -> None:
    from domaines.notifications.models import Notification, TypeNotification
    from domaines.notifications.services import conservation

    lue_le = timezone.now() - timedelta(days=10)
    Notification.objects.create(
        type_notification=TypeNotification.objects.all()[0],
        utilisateur=fabrique_utilisateur(),
        date_lecture=lue_le,
    )
    conservation.purger()
    assert Notification.objects.count() == 1
    regler("conservation_notifs_lues_j", "7")
    conservation.purger()
    assert Notification.objects.count() == 0
