"""Commande ``charger_demo`` : jeu de démonstration de Grand-Bassam.

Appelle, dans l'ordre, le chargeur de chaque domaine inscrit dans
``socle.demo``. Le mot de passe commun des comptes de démonstration est
celui de DEMO_MOT_DE_PASSE (fichier .env) s'il est renseigné, sinon le mot
de passe par défaut ci-dessous, connu de toute l'équipe et repris dans les
guides (cadrage/guide). Rejouable sans doublon. À ne lancer que sur une base
de développement ou de démonstration, jamais en production.
"""

from typing import Any

from django.core.management.base import BaseCommand
from django.db import transaction

from socle import environnement as env
from socle.demo import CHARGEURS

# Mot de passe commun des comptes de démonstration (données fictives) ; il
# n'ouvre que les bases de développement et de démonstration.
MOT_DE_PASSE_DEMO_PAR_DEFAUT = "ChantierSync2026!"


class Command(BaseCommand):
    help = "Charge le jeu de démonstration de Grand-Bassam, domaine par domaine (rejouable)."

    def handle(self, *args: Any, **options: Any) -> None:
        mot_de_passe = env.texte_facultatif("DEMO_MOT_DE_PASSE") or MOT_DE_PASSE_DEMO_PAR_DEFAUT
        with transaction.atomic():
            for chargeur in CHARGEURS:
                bilan = chargeur.charger(mot_de_passe)
                detail = ", ".join(f"{nombre} {nom}" for nom, nombre in bilan.items())
                self.stdout.write(f"{chargeur.domaine} : {detail}")
