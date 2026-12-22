"""Rôle de session posé par ``SET ROLE`` (hébergement derrière un relais)."""

from typing import Any

import pytest
from django.conf import settings
from django.db import connections
from django.db.backends.postgresql.base import DatabaseWrapper

from configuration.reglages import base
from socle.base_de_donnees.role_de_session import CLE_ROLE


def test_le_role_passe_par_l_option_de_demarrage_par_defaut(monkeypatch: Any) -> None:
    monkeypatch.setenv("DB_MIGRATION_ROLE", "chantiersync_proprietaire")
    monkeypatch.delenv("DB_ROLE_PAR_SET_ROLE", raising=False)
    monkeypatch.delenv("DB_SSLMODE", raising=False)
    connexion = base._connexion("DB_MIGRATION")
    assert connexion["OPTIONS"] == {"options": "-c role=chantiersync_proprietaire"}
    assert connexion[CLE_ROLE] is None


def test_derriere_un_relais_le_role_passe_par_set_role(monkeypatch: Any) -> None:
    monkeypatch.setenv("DB_MIGRATION_ROLE", "chantiersync_proprietaire")
    monkeypatch.setenv("DB_ROLE_PAR_SET_ROLE", "true")
    monkeypatch.setenv("DB_SSLMODE", "require")
    connexion = base._connexion("DB_MIGRATION")
    assert connexion["OPTIONS"] == {"sslmode": "require"}
    assert connexion[CLE_ROLE] == "chantiersync_proprietaire"


@pytest.mark.django_db(databases=["migration"])
def test_la_connexion_prend_le_role_des_son_ouverture() -> None:
    # Le rôle de migration est membre du rôle applicatif (sql/00_roles_et_bases.sql).
    description = dict(connections["migration"].settings_dict)
    description["OPTIONS"] = {
        cle: valeur for cle, valeur in description["OPTIONS"].items() if cle != "options"
    }
    description[CLE_ROLE] = settings.BD_ROLE_APPLICATION
    connexion = DatabaseWrapper(description, alias="essai_role")
    try:
        with connexion.cursor() as curseur:
            curseur.execute("SELECT current_user")
            assert curseur.fetchone()[0] == settings.BD_ROLE_APPLICATION
    finally:
        connexion.close()
