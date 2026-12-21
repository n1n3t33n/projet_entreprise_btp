"""Accès à la documentation de l'API depuis un navigateur."""

from typing import Any

import pytest
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db

SWAGGER = "/api/docs/swagger/"


@pytest.mark.parametrize("adresse", ["/", "/api/", "/api/docs/"])
def test_les_adresses_voisines_menent_a_swagger(adresse: str) -> None:
    reponse = APIClient().get(adresse)
    assert reponse.status_code == 302
    assert reponse["Location"] == SWAGGER


@pytest.mark.parametrize("adresse", [SWAGGER, "/api/docs/redoc/"])
def test_sans_connexion_la_page_renvoie_vers_la_connexion(adresse: str) -> None:
    reponse = APIClient().get(adresse)
    assert reponse.status_code == 302
    assert reponse["Location"].startswith("/admin/login/?next=")
    assert adresse in reponse["Location"].replace("%2F", "/")


def test_connecte_sans_le_droit_reste_refuse(client_authentifie: Any) -> None:
    """La redirection ne vaut que pour l'absence de connexion : un compte
    connecté sans le droit technique reste refusé (403), sans boucle."""
    assert client_authentifie(role="MAGASINIER").get(SWAGGER).status_code == 403


def test_le_schema_garde_ses_reponses_d_api() -> None:
    """Le schéma est lu par des outils : pas de page de connexion pour lui."""
    assert APIClient().get("/api/schema/").status_code == 401
