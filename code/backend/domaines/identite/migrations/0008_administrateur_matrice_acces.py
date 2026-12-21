"""Identité 0008 — l'administrateur gère les accès, pas les données métier.

Migration de DONNÉES. Jusqu'ici, chaque domaine accordait d'office toutes ses
permissions à l'administrateur (amorçage, ``socle.permissions_donnees``). Le
cahier des charges dit l'inverse (§ 5.1 : « L'administrateur gère les accès,
pas les données métier ») et la matrice d'accès 5.2 lui refuse le stock,
l'avancement, les fiches de route et les tableaux de bord. Décision de
l'équipe du 2026-12-21 : appliquer la matrice 5.2.

On retire donc au rôle ADMINISTRATEUR les permissions métier ci-dessous. Il
garde l'administration des accès (comptes, droits, appareils), le journal
d'audit, les paramètres système et le référentiel qu'il administre (structure,
catalogue, gammes, seuils). La matrice reste réglable à l'écran « Matrice des
droits » : ce retrait est un point de départ, pas un verrou.

Liste recopiée ici (et non importée) : une migration reste figée dans le temps.
"""

from typing import Any

from django.db import migrations

ROLE = "ADMINISTRATEUR"

PERMISSIONS_METIER = [
    # Stock (matrice 5.2 : « — » sur consulter, saisir, valider, inventaire).
    "api.stock.lire",
    "api.mouvements.lire",
    "api.mouvements.creer",
    "api.mouvements.valider",
    "api.annulations.creer",
    "api.inventaires.lire",
    "api.inventaires.creer",
    "api.inventaires.modifier",
    "api.inventaires.valider",
    # Avancement, étapes, fiches de route, tableaux de bord.
    "api.avancement.lire",
    "api.etapes.modifier",
    "api.etapes.valider",
    "api.fiches-route.lire",
    "api.fiches-route.creer",
    "api.fiches-route.modifier",
    "api.rapport-hebdomadaire.lire",
    # Espace acquéreur (« L(o) » pour l'acquéreur seul).
    "api.acquereur.lire",
    # Synchronisation : envoi depuis un téléphone de terrain, anomalies
    # traitées par le gestionnaire de stock et le chef de chantier (EF-SYN-05).
    "api.synchronisation.creer",
    "api.anomalies.lire",
    "api.anomalies.modifier",
]


def retirer_droits_metier(apps: Any, schema_editor: Any) -> None:
    DroitAccorde = apps.get_model("identite", "DroitAccorde")
    DroitAccorde.objects.filter(role_id=ROLE, permission_id__in=PERMISSIONS_METIER).delete()


def rendre_droits_metier(apps: Any, schema_editor: Any) -> None:
    """Retour arrière : l'état d'amorçage d'avant cette migration."""
    DroitAccorde = apps.get_model("identite", "DroitAccorde")
    Permission = apps.get_model("identite", "Permission")
    for code in Permission.objects.filter(code_permission__in=PERMISSIONS_METIER).values_list(
        "code_permission", flat=True
    ):
        DroitAccorde.objects.get_or_create(
            role_id=ROLE, permission_id=code, defaults={"portee": "GLOBALE"}
        )


class Migration(migrations.Migration):
    # Après toutes les migrations qui déclarent (et accordent) ces permissions.
    dependencies = [
        ("identite", "0007_compte_acquereur"),
        ("stock", "0005_permission_annuler"),
        ("avancement", "0003_permissions"),
        ("synchronisation", "0002_permissions"),
        ("pilotage", "0001_permissions"),
        ("acquereur", "0001_permissions"),
    ]

    operations = [migrations.RunPython(retirer_droits_metier, rendre_droits_metier)]
