"""Titres lisibles des opérations dans ReDoc et Swagger."""

from typing import Any

from socle.documentation_api import titre_operation, titres_lisibles


def test_titre_d_une_lecture_de_collection() -> None:
    assert titre_operation("get", "/api/referentiels/articles") == "Lire · referentiels › articles"


def test_titre_d_un_element() -> None:
    titre = titre_operation("put", "/api/referentiels/articles/{id_article}")
    assert titre == "Remplacer · referentiels › articles (un élément)"


def test_un_post_apres_un_identifiant_est_une_action() -> None:
    titre = titre_operation("post", "/api/gammes/{id_gamme}/publication")
    assert titre == "Action « publication » · gammes"


def test_un_post_sur_une_collection_est_une_creation() -> None:
    assert titre_operation("post", "/api/auth/comptes") == "Créer · auth › comptes"


def test_un_titre_existant_est_conserve() -> None:
    schema: dict[str, Any] = {"paths": {"/api/a": {"get": {"summary": "Déjà là"}}}}
    assert titres_lisibles(schema)["paths"]["/api/a"]["get"]["summary"] == "Déjà là"


def test_le_schema_reel_a_un_titre_pour_chaque_operation(client_authentifie: Any) -> None:
    schema = client_authentifie(role="ADMINISTRATEUR").get("/api/schema/?format=json").json()
    operations = [
        operation
        for methodes in schema["paths"].values()
        for methode, operation in methodes.items()
        if methode in {"get", "post", "put", "patch", "delete"}
    ]
    assert operations and all(operation.get("summary") for operation in operations)
