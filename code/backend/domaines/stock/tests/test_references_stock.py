"""Jeux de référence du stock téléchargés par le mobile (EF-SYN-04, F-14) :
lignes de stock et logements de destination, sorties à valider."""

from collections.abc import Callable
from typing import Any

import pytest
from rest_framework.test import APIClient

from domaines.identite.models import DroitAccorde
from domaines.stock.tests.outils import corps_mouvement, corps_sortie

pytestmark = pytest.mark.django_db

URL_REFERENCES = "/api/synchronisation/references"
Client = Callable[..., APIClient]


def _jeu(reponse: Any, code: str) -> Any:
    return next(j["donnees"] for j in reponse.data["jeux"] if j["type_donnee"] == code)


def test_le_mobile_recoit_les_lignes_et_les_logements_du_magasin(
    client_authentifie: Client, client_mobile: Client, chantier_stock: dict[str, Any]
) -> None:
    client_authentifie().post(
        "/api/mouvements", corps_mouvement(chantier_stock, "ENT_RECEPTION", "500"), format="json"
    )
    magasins = _jeu(client_mobile().get(URL_REFERENCES), "magasins_stock")
    magasin = next(m for m in magasins if m["id_magasin"] == str(chantier_stock["magasin"].pk))
    ligne = magasin["lignes"][0]
    assert ligne["article"]["code"] == "A1"
    assert ligne["stock"]["quantite"] == "500.000"
    assert magasin["logements"] == [
        {"id_logement": str(chantier_stock["logement"].pk), "numero": "A01"}
    ]


def test_le_valideur_recoit_les_sorties_en_attente(
    client_authentifie: Client, client_mobile: Client, chantier_stock: dict[str, Any]
) -> None:
    auteur = client_authentifie()
    auteur.post(
        "/api/mouvements", corps_mouvement(chantier_stock, "ENT_RECEPTION", "500"), format="json"
    )
    sortie = auteur.post(
        "/api/mouvements", corps_sortie(chantier_stock, "150"), format="json"
    ).json()
    a_valider = _jeu(client_mobile().get(URL_REFERENCES), "mouvements_a_valider")
    assert [m["uuid"] for m in a_valider] == [sortie["uuid"]]


def test_sans_droit_de_validation_pas_de_sorties_a_valider(
    client_mobile: Client, chantier_stock: dict[str, Any]
) -> None:
    for permission in ("api.synchronisation.creer", "api.stock.lire"):
        DroitAccorde.objects.create(
            role_id="TECHNICIEN", permission_id=permission, portee="GLOBALE"
        )
    reponse = client_mobile(role="TECHNICIEN").get(URL_REFERENCES)
    jeux = {j["type_donnee"] for j in reponse.data["jeux"]}
    assert "magasins_stock" in jeux
    assert "mouvements_a_valider" not in jeux
