"""Organisation 0006 — table ``parametre_application`` (MPD-2 v0.2) : réglages
communs à toute l'application. Générée par Django depuis ``models.py``.
"""

import uuid
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("organisation", "0005_acquereur_unique_par_logement"),
    ]

    operations = [
        migrations.CreateModel(
            name="ParametreApplication",
            fields=[
                (
                    "id_parametre",
                    models.UUIDField(
                        default=uuid.uuid4, editable=False, primary_key=True, serialize=False
                    ),
                ),
                ("cle", models.CharField(max_length=32)),
                ("famille", models.CharField(max_length=32)),
                ("type_valeur", models.CharField(max_length=32)),
                ("valeur", models.CharField(blank=True, max_length=120, null=True)),
                (
                    "valeur_min",
                    models.DecimalField(blank=True, decimal_places=3, max_digits=14, null=True),
                ),
                (
                    "valeur_max",
                    models.DecimalField(blank=True, decimal_places=3, max_digits=14, null=True),
                ),
                ("unite", models.CharField(blank=True, max_length=32, null=True)),
                ("libelle", models.CharField(max_length=120)),
            ],
            options={
                "verbose_name": "réglage de l'application",
                "verbose_name_plural": "réglages de l'application",
                "db_table": "parametre_application",
                "constraints": [
                    models.UniqueConstraint(fields=("cle",), name="uq_parametre_application_cle"),
                    models.CheckConstraint(
                        condition=models.Q(
                            (
                                "famille__in",
                                ("RAFRAICHISSEMENT", "ALERTES", "SESSIONS", "CONSERVATION"),
                            )
                        ),
                        name="ck_parametre_application_famille",
                    ),
                    models.CheckConstraint(
                        condition=models.Q(
                            ("type_valeur__in", ("ENTIER", "DECIMAL", "BOOLEEN", "TEXTE"))
                        ),
                        name="ck_parametre_application_type_valeur",
                    ),
                    models.CheckConstraint(
                        condition=models.Q(("valeur_min__lte", models.F("valeur_max"))),
                        name="ck_parametre_application_bornes",
                    ),
                ],
            },
        ),
    ]
