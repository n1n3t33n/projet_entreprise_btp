"""Finitions du schéma OpenAPI affiché par ReDoc et Swagger.

Sans titre (« summary »), ReDoc et Swagger affichent l'identifiant technique
de l'opération (« acquereur_logement_retrieve »). Ce crochet, appelé par
drf-spectacular après la génération du schéma, donne à chaque opération un
titre lisible et régulier, construit depuis la méthode et le chemin :
« Lire · referentiels › articles », « Action « publication » · gammes ».
La docstring de la vue reste la description complète ; le titre n'en est pas
tiré, car une même docstring décrit souvent plusieurs méthodes.
Le crochet ne change ni les chemins ni les contrats.
"""

from typing import Any

_VERBES = {
    "get": "Lire",
    "post": "Créer",
    "put": "Remplacer",
    "patch": "Modifier",
    "delete": "Supprimer",
}


def titre_operation(methode: str, chemin: str) -> str:
    """Titre lisible d'une opération, déduit de sa méthode et de son chemin."""
    segments = [s for s in chemin.strip("/").split("/") if s and s != "api"]
    # POST après un identifiant (/gammes/{id}/publication) : c'est une action
    # sur l'élément, pas une création.
    if methode == "post" and len(segments) >= 2 and segments[-2].startswith("{"):
        ressource = " › ".join(s for s in segments[:-2] if not s.startswith("{"))
        return f"Action « {segments[-1]} » · {ressource}"
    verbe = _VERBES.get(methode, methode.upper())
    ressource = " › ".join(s for s in segments if not s.startswith("{"))
    precision = " (un élément)" if segments and segments[-1].startswith("{") else ""
    return f"{verbe} · {ressource}{precision}"


def titres_lisibles(result: dict[str, Any], **_: Any) -> dict[str, Any]:
    """Crochet POSTPROCESSING_HOOKS : ajoute un « summary » à chaque opération."""
    for chemin, operations in result.get("paths", {}).items():
        for methode, operation in operations.items():
            if methode in _VERBES and not operation.get("summary"):
                operation["summary"] = titre_operation(methode, chemin)
    return result
