"""Identité 0009 — permissions des équipes (données, EF-REF-06, EF-AUT-07).

Le cahier confie la gestion des équipes et le rattachement des techniciens
à l'administrateur et au chef de chantier (EF-REF-06, profils ADM et CCH ;
arbitrage du 2026-12-22). La composition d'une équipe est un attribut des
comptes (EF-AUT-01) : l'administrateur les reçoit donc (amorçage), comme les
autres permissions d'accès. Les droits du chef de chantier et du responsable
technique (lecture) relèvent de la matrice, réglée par le jeu de
démonstration ou à l'écran « Matrice des droits ».
"""

from typing import Any

from django.db import migrations

from socle import permissions_donnees

PERMISSIONS = [
    ("api", "equipes", "LIRE", "Consulter les équipes et leurs membres"),
    ("api", "equipes", "CREER", "Créer une équipe ou y ajouter un membre"),
    ("api", "equipes", "MODIFIER", "Modifier une équipe ou l'appartenance d'un membre"),
]


def declarer(apps: Any, schema_editor: Any) -> None:
    permissions_donnees.declarer(apps, PERMISSIONS)


def retirer(apps: Any, schema_editor: Any) -> None:
    permissions_donnees.retirer(apps, PERMISSIONS)


class Migration(migrations.Migration):
    dependencies = [("identite", "0008_administrateur_matrice_acces")]

    operations = [migrations.RunPython(declarer, retirer)]
