"""Essai de charge Locust des parcours principaux de ChantierSync.

Chaque profil simulé reprend un métier du chantier de démonstration et
enchaîne les lectures qu'il fait réellement au quotidien (pondérées par leur
fréquence). Une sonde anonyme vérifie la santé du service en parallèle.

Lancement (serveur de développement démarré, jeu de démonstration chargé) :

    $env:CHARGE_MOT_DE_PASSE = "<mot de passe des comptes de démonstration>"
    python -m locust -f charge/locustfile.py --host http://127.0.0.1:8000 \
        --headless -u 10 -r 2 -t 1m

Le mot de passe n'est jamais écrit dans le code : il est lu dans
CHARGE_MOT_DE_PASSE (ou, à défaut, DEMO_MOT_DE_PASSE). Les limites de débit
du serveur (LIMITE_UTILISATEUR, LIMITE_CONNEXION_IP,
LIMITE_CONNEXION_IDENTIFIANT) doivent être relevées pour l'essai : sinon les
refus 429, voulus en production, apparaissent comme des échecs.
"""

from __future__ import annotations

import os

from locust import HttpUser, between, events, task

PREFIXE = "/api"


def mot_de_passe() -> str:
    """Mot de passe des comptes de démonstration, lu dans l'environnement."""
    valeur = os.environ.get("CHARGE_MOT_DE_PASSE") or os.environ.get("DEMO_MOT_DE_PASSE")
    if not valeur:
        raise RuntimeError(
            "Définir CHARGE_MOT_DE_PASSE (mot de passe des comptes de démonstration)."
        )
    return valeur


@events.test_start.add_listener
def verifier_configuration(**_: object) -> None:
    """Échoue tout de suite si le mot de passe manque (plutôt que 401 en série)."""
    mot_de_passe()


class ProfilConnecte(HttpUser):
    """Base commune : connexion au démarrage, jeton porté par chaque requête."""

    abstract = True
    wait_time = between(1, 3)
    identifiant = ""

    def on_start(self) -> None:
        reponse = self.client.post(
            f"{PREFIXE}/auth/connexion",
            json={"identifiant": self.identifiant, "mot_de_passe": mot_de_passe()},
            name="auth/connexion",
        )
        reponse.raise_for_status()
        jeton = reponse.json()["jeton"]
        self.client.headers.update({"Authorization": f"Bearer {jeton}"})

    def lire(self, chemin: str) -> None:
        """GET authentifié ; le nom regroupe les statistiques par point d'entrée."""
        self.client.get(f"{PREFIXE}/{chemin}", name=chemin)


class Magasinier(ProfilConnecte):
    """Consulte le stock et le journal des mouvements toute la journée."""

    identifiant = "magasinier"
    weight = 3

    @task(3)
    def articles(self) -> None:
        self.lire("referentiels/articles")

    @task(2)
    def mouvements(self) -> None:
        self.lire("mouvements")

    @task(1)
    def alertes(self) -> None:
        self.lire("stock/alertes")


class GestionnaireStock(ProfilConnecte):
    """Valide les sorties et surveille les alertes de seuil."""

    identifiant = "gestionnaire"
    weight = 1

    @task(2)
    def a_valider(self) -> None:
        self.lire("mouvements/a-valider")

    @task(1)
    def alertes(self) -> None:
        self.lire("stock/alertes")


class Technicien(ProfilConnecte):
    """Ouvre sa fiche de route plusieurs fois par jour."""

    identifiant = "technicien"
    weight = 3

    @task
    def fiche_courante(self) -> None:
        self.lire("fiches-route/courante")


class ChefChantier(ProfilConnecte):
    """Suit l'avancement et ce qui attend sa décision."""

    identifiant = "chef"
    weight = 2

    @task(2)
    def etapes_a_valider(self) -> None:
        self.lire("avancement/etapes-a-valider")

    @task(1)
    def synthese(self) -> None:
        self.lire("avancement/synthese")

    @task(1)
    def mouvements(self) -> None:
        # Le chef lit les mouvements. Il peut aussi valider les sorties
        # (mouvements.VALIDER, EF-STK-09), mais ce scénario de charge ne fait
        # que lire ; l'annulation relève d'annulations.CREER.
        self.lire("mouvements")


class ResponsableTechnique(ProfilConnecte):
    """Vise les étapes et consulte la synthèse par zone."""

    identifiant = "responsable"
    weight = 1

    @task(2)
    def etapes_a_valider(self) -> None:
        self.lire("avancement/etapes-a-valider")

    @task(1)
    def zones(self) -> None:
        self.lire("avancement/zones")


class SondeSante(HttpUser):
    """Sonde anonyme de vivacité, comme celle de l'hébergeur."""

    weight = 1
    wait_time = between(5, 10)

    @task
    def vivacite(self) -> None:
        self.client.get(f"{PREFIXE}/sante/vivacite", name="sante/vivacite")
