"""Rappels des alertes de stock ouvertes et escalade à la direction
(services/rappels.py, réglages de la famille « alertes »)."""

from collections.abc import Callable
from datetime import timedelta
from decimal import Decimal
from typing import Any

import pytest
from django.core.cache import cache
from django.core.management import call_command
from django.utils import timezone

from domaines.notifications.models import Notification
from domaines.notifications.services import rappels
from domaines.organisation.models import ParametreApplication
from domaines.referentiels.models import Article, UniteMesure
from domaines.stock.models import Alerte, SeuilStock, StockCourant
from socle.models import ExecutionTraitement

pytestmark = pytest.mark.django_db

FabriqueAlerte = Callable[..., Alerte]


def regler(cle: str, valeur: str) -> None:
    ParametreApplication.objects.filter(cle=cle).update(valeur=valeur)
    cache.clear()


@pytest.fixture
def gestionnaire(fabrique_utilisateur: Any) -> Any:
    """Abonné par défaut aux alertes de seuil et de stock négatif (0002)."""
    return fabrique_utilisateur(role="GESTIONNAIRE_STOCK")


@pytest.fixture
def alerte(magasin: Any) -> FabriqueAlerte:
    """Alerte ouverte il y a ``heures`` heures, sur un stock au ``niveau`` donné."""
    sac = UniteMesure.objects.create(code_unite="SAC", libelle="sac", type_unite="MASSE")
    compteur = iter(range(1, 100))

    def fabriquer(
        heures: float,
        niveau: str = "CRITIQUE",
        type_alerte: str = "SEUIL_CRITIQUE",
        statut: str = "OUVERTE",
    ) -> Alerte:
        numero = next(compteur)
        article = Article.objects.create(
            code=f"A{numero}", designation=f"Ciment {numero}", origine="ACHAT", unite_mesure=sac
        )
        seuil = SeuilStock.objects.create(magasin=magasin, article=article)
        stock = StockCourant.objects.create(
            seuil_stock=seuil, quantite=Decimal("3"), niveau_alerte=niveau
        )
        return Alerte.objects.create(
            type_alerte=type_alerte,
            niveau=niveau,
            message=f"Ciment {numero} : stock bas.",
            statut=statut,
            stock_courant=stock,
            date_emission=timezone.now() - timedelta(hours=heures),
        )

    return fabriquer


def recus(utilisateur: Any, code: str | None = None) -> list[Notification]:
    requete = Notification.objects.filter(utilisateur=utilisateur)
    if code is not None:
        requete = requete.filter(type_notification_id=code)
    return list(requete.order_by("date_creation"))


# --- Rappels --------------------------------------------------------------------
def test_pas_de_rappel_avant_l_intervalle(alerte: FabriqueAlerte, gestionnaire: Any) -> None:
    alerte(heures=5)  # urgente : 6 h
    assert rappels.rappeler().startswith("0 rappel")
    assert recus(gestionnaire) == []


def test_le_rappel_part_a_l_intervalle_et_une_seule_fois(
    alerte: FabriqueAlerte, gestionnaire: Any
) -> None:
    ouverte = alerte(heures=7)
    assert rappels.rappeler().startswith("1 rappel")
    rappels.rappeler()  # rejoué dans la même heure : rien de plus
    (rappel,) = recus(gestionnaire)
    assert rappel.type_notification_id == "SEUIL_CRITIQUE"
    assert rappel.alerte_id == ouverte.pk
    assert rappel.message == f"Rappel : {ouverte.message}"


def test_chaque_nouvel_intervalle_donne_un_nouveau_rappel(
    alerte: FabriqueAlerte, gestionnaire: Any
) -> None:
    alerte(heures=7)
    rappels.rappeler()
    rappels.rappeler(maintenant=timezone.now() + timedelta(hours=6))
    assert len(recus(gestionnaire)) == 2


def test_l_urgence_suit_le_niveau_actuel_du_stock(
    alerte: FabriqueAlerte, gestionnaire: Any
) -> None:
    alerte(heures=3, niveau="VIDE")  # alerte critique, stock tombé à zéro : 2 h
    rappels.rappeler()
    assert len(recus(gestionnaire)) == 1


def test_un_stock_negatif_est_rappele_au_rythme_immediat(
    alerte: FabriqueAlerte, gestionnaire: Any
) -> None:
    alerte(heures=3, niveau="VIDE", type_alerte="STOCK_NEGATIF")
    rappels.rappeler()
    assert len(recus(gestionnaire, "STOCK_NEGATIF")) == 1


def test_l_intervalle_vient_des_reglages(alerte: FabriqueAlerte, gestionnaire: Any) -> None:
    alerte(heures=1.5, niveau="MINIMAL", type_alerte="SEUIL_MINIMAL")
    rappels.rappeler()
    assert recus(gestionnaire) == []  # à surveiller : 24 h par défaut
    regler("rappel_surveillance_h", "1")
    rappels.rappeler()
    assert len(recus(gestionnaire)) == 1


@pytest.mark.parametrize(
    ("niveau", "type_alerte", "statut"),
    [
        ("CRITIQUE", "SEUIL_CRITIQUE", "TRAITEE"),  # le stock est remonté
        ("NORMAL", "SEUIL_CRITIQUE", "OUVERTE"),  # fermeture pas encore écrite
        ("CRITIQUE", "VALIDATION_EN_RETARD", "OUVERTE"),  # a sa propre relance
    ],
)
def test_rien_n_est_rappele_hors_des_alertes_de_stock_ouvertes(
    alerte: FabriqueAlerte, gestionnaire: Any, niveau: str, type_alerte: str, statut: str
) -> None:
    alerte(heures=50, niveau=niveau, type_alerte=type_alerte, statut=statut)
    rappels.rappeler()
    assert recus(gestionnaire) == []


# --- Escalade -------------------------------------------------------------------
def test_sans_escalade_activee_la_direction_n_est_pas_prevenue(
    alerte: FabriqueAlerte, fabrique_utilisateur: Any
) -> None:
    direction = fabrique_utilisateur(role="DIRECTION")
    alerte(heures=30)  # 5 rappels de 6 h
    rappels.rappeler()
    assert recus(direction) == []


def test_l_escalade_previent_la_direction_une_fois_les_rappels_depasses(
    alerte: FabriqueAlerte, fabrique_utilisateur: Any
) -> None:
    direction = fabrique_utilisateur(role="DIRECTION")
    regler("escalade_active", "true")
    ouverte = alerte(heures=19)  # rang 3 : pas encore au-delà des 3 rappels
    rappels.rappeler()
    assert recus(direction) == []

    assert rappels.rappeler(maintenant=timezone.now() + timedelta(hours=6)).endswith(
        "1 escalade(s) à la direction."
    )
    rappels.rappeler(maintenant=timezone.now() + timedelta(hours=12))
    (avis,) = recus(direction, "ALERTE_ESCALADEE")
    assert avis.alerte_id == ouverte.pk
    assert avis.message.startswith("Toujours sans réponse après 3 rappels")


def test_le_nombre_de_rappels_avant_escalade_est_reglable(
    alerte: FabriqueAlerte, fabrique_utilisateur: Any
) -> None:
    direction = fabrique_utilisateur(role="DIRECTION")
    regler("escalade_active", "true")
    regler("escalade_apres_rappels", "1")
    alerte(heures=13)  # rang 2
    rappels.rappeler()
    assert len(recus(direction, "ALERTE_ESCALADEE")) == 1


# --- Traitement planifié --------------------------------------------------------
def test_les_rappels_sont_un_traitement_planifie(alerte: FabriqueAlerte, gestionnaire: Any) -> None:
    alerte(heures=7)
    call_command("lancer_traitement", "rappeler_alertes")
    execution = ExecutionTraitement.objects.get(nom_traitement="rappeler_alertes")
    assert execution.statut == "REUSSI"
    assert len(recus(gestionnaire)) == 1
