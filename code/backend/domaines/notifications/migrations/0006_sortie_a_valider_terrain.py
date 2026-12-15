"""Notifications 0006 — « sortie à valider » aussi au chef de chantier et au
responsable technique (EF-STK-09, SQ-2 message 14).

Les profils de EF-STK-09 sont le gestionnaire de stock, le chef de chantier
et le responsable technique ; le diagramme SQ-2 notifie le chef de chantier.
Seul le gestionnaire était abonné (0002). Chacun n'est prévenu que pour les
magasins couverts par son périmètre (``titulaires``). Valeurs figées.
"""

from typing import Any

from django.db import migrations

CODE = "SORTIE_A_VALIDER"
ROLES = ("CHEF_CHANTIER", "RESPONSABLE_TECHNIQUE")


def declarer(apps: Any, schema_editor: Any) -> None:
    AbonnementNotification = apps.get_model("notifications", "AbonnementNotification")
    for role in ROLES:
        AbonnementNotification.objects.get_or_create(
            type_notification_id=CODE, role_id=role, defaults={"canal": "APPLICATION"}
        )


def retirer(apps: Any, schema_editor: Any) -> None:
    apps.get_model("notifications", "AbonnementNotification").objects.filter(
        type_notification_id=CODE, role_id__in=ROLES
    ).delete()


class Migration(migrations.Migration):
    dependencies = [("notifications", "0005_etape_franchie")]

    operations = [migrations.RunPython(declarer, retirer)]
