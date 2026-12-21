"""Compte métier par défaut des tests d'un domaine (matrice d'accès 5.2).

L'administrateur gère les accès, pas les données métier (identité 0008) : les
tests du stock, de l'avancement et de la synchronisation ne peuvent plus agir
« en administrateur ». Chaque ``conftest`` de ces domaines enveloppe donc les
fabriques communes (``fabrique_utilisateur``, ``client_authentifie``,
``client_mobile``) : sans rôle demandé, le compte prend le rôle que la matrice
prévoit pour ce domaine, avec ses droits du jeu de démonstration. Un rôle
demandé explicitement (par mot-clé ou en position) est respecté tel quel.
"""

from collections.abc import Callable
from typing import Any

from domaines.identite.demo import accorder_droits_demo


def role_par_defaut(
    fabrique: Callable[..., Any], role: str, position: int = 0
) -> Callable[..., Any]:
    """Enveloppe ``fabrique`` ; ``position`` est le rang de son paramètre
    « role » (0 pour ``client_authentifie``, 1 pour ``client_mobile``)."""

    def construire(*args: Any, **kwargs: Any) -> Any:
        if "role" not in kwargs and len(args) <= position:
            accorder_droits_demo(role)
            kwargs["role"] = role
        return fabrique(*args, **kwargs)

    return construire
