"""Rôle de session posé à l'ouverture d'une connexion (``SET ROLE``).

En temps normal, la connexion des migrations prend le rôle propriétaire par
l'option de démarrage ``-c role=…`` (``configuration/reglages/base.py``).
Derrière un relais de connexions comme Supavisor (Supabase, hébergement
provisoire), cette option n'est pas garantie d'arriver jusqu'à PostgreSQL :
``DB_ROLE_PAR_SET_ROLE=true`` remplace alors l'option par un ``SET ROLE``
exécuté dès l'ouverture de la connexion. En mode « session » du relais, une
connexion cliente garde la même session PostgreSQL : le rôle tient jusqu'à
la fermeture, exactement comme avec l'option.
"""

from typing import Any

from psycopg import sql

# Clé ajoutée à la description d'une connexion (``DATABASES``) quand le rôle
# passe par ``SET ROLE``.
CLE_ROLE = "ROLE_DE_SESSION"


def poser_role(sender: Any, connection: Any, **kwargs: Any) -> None:
    """Récepteur de ``connection_created`` : prend le rôle prévu, s'il y en a un."""
    role = connection.settings_dict.get(CLE_ROLE)
    if not role:
        return
    with connection.cursor() as curseur:
        curseur.execute(sql.SQL("SET ROLE {}").format(sql.Identifier(role)))
