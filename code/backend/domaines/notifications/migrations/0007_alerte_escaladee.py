"""Notifications 0007 — avis « alerte de stock sans réponse » à la direction.

Escalade des rappels d'alerte (services/rappels.py), prévue par les réglages
de l'application « Prévenir la direction sans réponse » et « Rappels avant de
prévenir la direction » (organisation 0007). Le type et son abonnement sont
des DONNÉES, comme le catalogue initial (0002) : la liste des rôles prévenus
se règle ensuite dans l'administration. Valeurs figées.
"""

from typing import Any

from django.db import migrations

CODE = "ALERTE_ESCALADEE"
ROLE = "DIRECTION"


def declarer(apps: Any, schema_editor: Any) -> None:
    apps.get_model("notifications", "TypeNotification").objects.update_or_create(
        code_type=CODE,
        defaults={
            "libelle": "Alerte de stock sans réponse",
            "modele_message": "{message}",
            "canal_defaut": "APPLICATION",
        },
    )
    apps.get_model("notifications", "AbonnementNotification").objects.get_or_create(
        type_notification_id=CODE, role_id=ROLE, defaults={"canal": "APPLICATION"}
    )


def retirer(apps: Any, schema_editor: Any) -> None:
    apps.get_model("notifications", "Notification").objects.filter(
        type_notification_id=CODE
    ).delete()
    apps.get_model("notifications", "AbonnementNotification").objects.filter(
        type_notification_id=CODE
    ).delete()
    apps.get_model("notifications", "TypeNotification").objects.filter(code_type=CODE).delete()


class Migration(migrations.Migration):
    dependencies = [("notifications", "0006_sortie_a_valider_terrain")]

    operations = [migrations.RunPython(declarer, retirer)]
