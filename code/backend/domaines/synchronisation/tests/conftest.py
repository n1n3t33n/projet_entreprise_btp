"""Fixtures du domaine synchronisation."""

from collections.abc import Callable
from typing import Any

import pytest

from domaines.identite.tests.roles_metier import role_par_defaut

# --- Compte métier par défaut (matrice 5.2, identité 0008) -----------------------
# Le gestionnaire de stock envoie des lots, décide sur les sorties et traite
# les anomalies (EF-SYN-05).
ROLE_PAR_DEFAUT = "GESTIONNAIRE_STOCK"


@pytest.fixture
def fabrique_utilisateur(fabrique_utilisateur: Callable[..., Any]) -> Callable[..., Any]:
    return role_par_defaut(fabrique_utilisateur, ROLE_PAR_DEFAUT)


@pytest.fixture
def client_authentifie(client_authentifie: Callable[..., Any]) -> Callable[..., Any]:
    return role_par_defaut(client_authentifie, ROLE_PAR_DEFAUT)


@pytest.fixture
def client_mobile(client_mobile: Callable[..., Any]) -> Callable[..., Any]:
    return role_par_defaut(client_mobile, ROLE_PAR_DEFAUT, position=1)
