"""L'administrateur gère les accès, pas les données métier (cahier § 5.1,
matrice d'accès 5.2, migration identité 0008)."""

import importlib
from typing import Any

import pytest
from django.apps import apps

from domaines.identite.models import DroitAccorde

pytestmark = pytest.mark.django_db

MIGRATION = importlib.import_module(
    "domaines.identite.migrations.0008_administrateur_matrice_acces"
)

# Écrans métier que la matrice 5.2 refuse à l'administrateur (« — »).
ROUTES_METIER = [
    "/api/mouvements",
    "/api/mouvements/a-valider",
    "/api/inventaires",
    "/api/stock/alertes",
    "/api/avancement/synthese",
    "/api/fiches-route",
    "/api/pilotage/stock/synthese",
    "/api/pilotage/avancement/chantier",
    "/api/synchronisation/anomalies",
]

# Ce qu'il garde : accès, droits, audit, référentiel administré.
ROUTES_ADMINISTRATION = [
    "/api/auth/comptes",
    "/api/droits/roles",
    "/api/droits/permissions",
    "/api/referentiels/articles",
    "/api/gammes",
]


def _droits_admin() -> set[str]:
    return set(
        DroitAccorde.objects.filter(role_id="ADMINISTRATEUR").values_list(
            "permission_id", flat=True
        )
    )


@pytest.mark.parametrize("route", ROUTES_METIER)
def test_l_administrateur_est_refuse_sur_les_donnees_metier(
    client_authentifie: Any, route: str
) -> None:
    reponse = client_authentifie(role="ADMINISTRATEUR").get(route)
    assert reponse.status_code == 403
    assert reponse.json()["motif"] == "ACCES_REFUSE"


def test_l_administrateur_ne_saisit_pas_de_mouvement(client_authentifie: Any) -> None:
    reponse = client_authentifie(role="ADMINISTRATEUR").post("/api/mouvements", {}, format="json")
    assert reponse.status_code == 403


@pytest.mark.parametrize("route", ROUTES_ADMINISTRATION)
def test_l_administrateur_garde_l_administration_des_acces(
    client_authentifie: Any, route: str
) -> None:
    assert client_authentifie(role="ADMINISTRATEUR").get(route).status_code == 200


def test_aucune_permission_metier_ne_reste_a_l_administrateur() -> None:
    assert _droits_admin().isdisjoint(MIGRATION.PERMISSIONS_METIER)


def test_la_migration_se_defait_puis_se_rejoue() -> None:
    MIGRATION.rendre_droits_metier(apps, None)
    assert set(MIGRATION.PERMISSIONS_METIER) <= _droits_admin()
    MIGRATION.rendre_droits_metier(apps, None)  # sans doublon
    assert (
        DroitAccorde.objects.filter(
            role_id="ADMINISTRATEUR", permission_id="api.stock.lire"
        ).count()
        == 1
    )
    MIGRATION.retirer_droits_metier(apps, None)
    assert _droits_admin().isdisjoint(MIGRATION.PERMISSIONS_METIER)
