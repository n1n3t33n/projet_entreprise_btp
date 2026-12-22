"""Organisation 0008 — famille « organisation du travail » et réglage des chefs d'équipe.

Une équipe n'est rattachée à aucun chantier (MPD-1) : le choix d'un ou de
plusieurs chefs par équipe est donc un réglage commun à l'application, tenu
par l'administrateur (2026-12-22). ``valeur`` reste NULL : par défaut,
plusieurs chefs sont permis, comme avant.
"""

from typing import Any

from django.db import migrations, models

CLE = "plusieurs_chefs_equipe"


def declarer(apps: Any, schema_editor: Any) -> None:
    ParametreApplication = apps.get_model("organisation", "ParametreApplication")
    ParametreApplication.objects.update_or_create(
        cle=CLE,
        defaults={
            "famille": "ORGANISATION",
            "type_valeur": "BOOLEEN",
            "valeur_min": None,
            "valeur_max": None,
            "unite": None,
            "libelle": "Plusieurs chefs par équipe",
        },
    )


def retirer(apps: Any, schema_editor: Any) -> None:
    ParametreApplication = apps.get_model("organisation", "ParametreApplication")
    ParametreApplication.objects.filter(cle=CLE).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("organisation", "0007_reglages_et_permissions"),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name="parametreapplication",
            name="ck_parametre_application_famille",
        ),
        migrations.AddConstraint(
            model_name="parametreapplication",
            constraint=models.CheckConstraint(
                condition=models.Q(
                    famille__in=(
                        "RAFRAICHISSEMENT",
                        "ALERTES",
                        "SESSIONS",
                        "CONSERVATION",
                        "ORGANISATION",
                    )
                ),
                name="ck_parametre_application_famille",
            ),
        ),
        migrations.RunPython(declarer, retirer),
    ]
