"""Commande ``charger_demo`` : jeu de démonstration de Grand-Bassam.

Appelle, dans l'ordre, le chargeur de chaque domaine inscrit dans
``socle.demo``. Le mot de passe commun des comptes de démonstration est lu
dans DEMO_MOT_DE_PASSE (fichier .env, jamais committé) : aucun mot de passe
n'est écrit dans le code ni dans les guides. Il doit respecter les règles de
robustesse de l'application (AUTH_PASSWORD_VALIDATORS) et n'est enregistré
qu'haché (``set_password``). Rejouable sans doublon. À ne lancer que sur une
base de développement ou de démonstration, jamais en production.
"""

from typing import Any

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from socle import environnement as env
from socle.demo import CHARGEURS


def mot_de_passe_demo() -> str:
    """Mot de passe de démonstration lu dans l'environnement, et vérifié."""
    valeur = env.texte_facultatif("DEMO_MOT_DE_PASSE")
    if valeur is None:
        raise CommandError(
            "DEMO_MOT_DE_PASSE est vide : choisissez le mot de passe de "
            "démonstration dans code/backend/.env (il ne s'écrit ni dans le code "
            "ni dans les guides)."
        )
    try:
        validate_password(valeur)
    except ValidationError as erreur:
        raise CommandError(
            "DEMO_MOT_DE_PASSE est trop faible : " + " ".join(erreur.messages)
        ) from erreur
    return valeur


class Command(BaseCommand):
    help = "Charge le jeu de démonstration de Grand-Bassam, domaine par domaine (rejouable)."

    def handle(self, *args: Any, **options: Any) -> None:
        mot_de_passe = mot_de_passe_demo()
        with transaction.atomic():
            for chargeur in CHARGEURS:
                bilan = chargeur.charger(mot_de_passe)
                detail = ", ".join(f"{nombre} {nom}" for nom, nombre in bilan.items())
                self.stdout.write(f"{chargeur.domaine} : {detail}")
