"""Qui décide sur le stock : profils du backlog (UC-1, SQ-2).

- EF-STK-09, valider une sortie : gestionnaire, chef de chantier, responsable
  technique (permission ``mouvements.VALIDER``) ;
- EF-STK-11, annuler par contre-mouvement : magasinier, gestionnaire
  (permission distincte ``annulations.CREER``) ;
- valider un écart d'inventaire : gestionnaire et responsable technique
  (matrice 5.2 « Inventaire : valider les écarts et ajuster »), pas le chef
  de chantier.
"""

from collections.abc import Callable
from typing import Any

import pytest
from rest_framework.test import APIClient

from domaines.identite.demo import DROITS_API_SUPPLEMENTAIRES
from domaines.identite.models import DroitAccorde, Permission
from domaines.notifications.models import Notification
from domaines.stock.tests.outils import corps_mouvement, corps_sortie

pytestmark = pytest.mark.django_db

Client = Callable[..., APIClient]


def _accorder(role: str, *permissions: str) -> None:
    for permission in permissions:
        DroitAccorde.objects.create(role_id=role, permission_id=permission, portee="GLOBALE")


@pytest.fixture
def sortie(client_authentifie: Client, chantier_stock: dict[str, Any]) -> dict[str, Any]:
    """Réception de 500 puis sortie de 150 : au-delà du seuil de validation."""
    auteur = client_authentifie()
    auteur.post(
        "/api/mouvements", corps_mouvement(chantier_stock, "ENT_RECEPTION", "500"), format="json"
    )
    return auteur.post("/api/mouvements", corps_sortie(chantier_stock, "150"), format="json").json()


def test_le_chef_de_chantier_valide_une_sortie_avec_le_droit_valider(
    client_authentifie: Client, sortie: dict[str, Any]
) -> None:
    _accorder("CHEF_CHANTIER", "api.mouvements.valider")
    chef = client_authentifie(role="CHEF_CHANTIER")
    assert [m["uuid"] for m in chef.get("/api/mouvements/a-valider").json()] == [sortie["uuid"]]
    reponse = chef.post(
        f"/api/mouvements/{sortie['uuid']}/validation", {"decision": "ACCEPTE"}, format="json"
    )
    assert reponse.status_code == 200
    assert reponse.json()["statut_validation"] == "VALIDE"


def test_valider_ne_donne_plus_le_droit_d_annuler(
    client_authentifie: Client, sortie: dict[str, Any]
) -> None:
    _accorder("CHEF_CHANTIER", "api.mouvements.valider")
    chef = client_authentifie(role="CHEF_CHANTIER")
    url = f"/api/mouvements/{sortie['uuid']}/annulation"
    assert chef.post(url, {"motif": "erreur"}, format="json").status_code == 403


def test_le_magasinier_annule_avec_le_seul_droit_d_annulation(
    client_authentifie: Client, sortie: dict[str, Any]
) -> None:
    _accorder("MAGASINIER", "api.annulations.creer")
    magasinier = client_authentifie(role="MAGASINIER")
    url = f"/api/mouvements/{sortie['uuid']}/annulation"
    assert magasinier.post(url, {"motif": "saisie en double"}, format="json").status_code == 201
    decision = magasinier.post(
        f"/api/mouvements/{sortie['uuid']}/validation", {"decision": "ACCEPTE"}, format="json"
    )
    assert decision.status_code == 403


def test_la_sortie_a_valider_previent_aussi_chef_et_responsable_technique(
    client_authentifie: Client, chantier_stock: dict[str, Any], fabrique_utilisateur: Any
) -> None:
    chef = fabrique_utilisateur(role="CHEF_CHANTIER")
    responsable = fabrique_utilisateur(role="RESPONSABLE_TECHNIQUE")
    gestionnaire = fabrique_utilisateur(role="GESTIONNAIRE_STOCK")
    auteur = client_authentifie()
    auteur.post(
        "/api/mouvements", corps_mouvement(chantier_stock, "ENT_RECEPTION", "500"), format="json"
    )
    auteur.post("/api/mouvements", corps_sortie(chantier_stock, "150"), format="json")
    prevenus = set(
        Notification.objects.filter(type_notification_id="SORTIE_A_VALIDER").values_list(
            "utilisateur_id", flat=True
        )
    )
    assert prevenus == {chef.pk, responsable.pk, gestionnaire.pk}


def test_la_permission_d_annulation_existe_sans_revenir_a_l_administrateur() -> None:
    """L'administrateur gère les accès, pas le stock (matrice 5.2, identité 0008)."""
    assert Permission.objects.filter(code_permission="api.annulations.creer").exists()
    assert not DroitAccorde.objects.filter(
        role_id="ADMINISTRATEUR", permission_id="api.annulations.creer"
    ).exists()
    libelle = Permission.objects.get(code_permission="api.mouvements.valider").libelle
    assert "annuler" not in libelle.lower()


@pytest.mark.parametrize(
    ("role", "attendues", "absentes"),
    [
        ("CHEF_CHANTIER", {"api.mouvements.valider"}, {"api.inventaires.valider"}),
        (
            "RESPONSABLE_TECHNIQUE",
            {"api.mouvements.valider", "api.inventaires.valider"},
            {"api.annulations.creer", "api.mouvements.creer"},
        ),
        ("GESTIONNAIRE_STOCK", {"api.inventaires.valider"}, set()),
        ("GESTIONNAIRE_STOCK", {"api.mouvements.valider", "api.annulations.creer"}, set()),
        ("MAGASINIER", {"api.annulations.creer"}, {"api.mouvements.valider"}),
    ],
)
def test_matrice_de_demonstration_conforme_aux_profils_du_backlog(
    role: str, attendues: set[str], absentes: set[str]
) -> None:
    droits = set(DROITS_API_SUPPLEMENTAIRES[role])
    assert attendues <= droits
    assert not absentes & droits


def test_recharger_la_demo_retire_au_chef_la_validation_des_ecarts() -> None:
    """Une base chargée avant la correction suit la matrice au rechargement."""
    from domaines.identite.demo import appliquer_matrice

    _accorder("CHEF_CHANTIER", "api.inventaires.valider")
    appliquer_matrice()
    assert not DroitAccorde.objects.filter(
        role_id="CHEF_CHANTIER", permission_id="api.inventaires.valider"
    ).exists()
    assert DroitAccorde.objects.filter(
        role_id="RESPONSABLE_TECHNIQUE", permission_id="api.inventaires.valider"
    ).exists()
