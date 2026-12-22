"""Déclaration de l'application technique « socle »."""

from django.apps import AppConfig


class ConfigurationSocle(AppConfig):
    """Socle de service : fonctions PostgreSQL partagées, table technique
    ``execution_traitement``, cadres communs (import CSV, traitements
    planifiés, métriques, alertes). Ne dépend d'aucun domaine."""

    name = "socle"
    label = "socle"
    verbose_name = "Socle de service"

    def ready(self) -> None:
        from django.db.backends.signals import connection_created

        from socle.base_de_donnees.partitions import preparer_partitions
        from socle.base_de_donnees.role_de_session import poser_role

        # Rôle de session derrière un relais de connexions (DB_ROLE_PAR_SET_ROLE).
        connection_created.connect(poser_role, dispatch_uid="socle.poser_role")
        from socle.traitements import declarer_traitement

        # Premier traitement planifié (6.5), lancé chaque jour par la plateforme.
        declarer_traitement("creer_partitions", preparer_partitions)
        # Sauvegarde chiffrée de la base (EF-ADM-01, Q-BG).
        from socle import sauvegarde

        declarer_traitement("sauvegarder_base", sauvegarde.traitement)
