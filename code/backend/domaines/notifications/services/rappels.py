"""Rappels des alertes de stock restées ouvertes, et escalade à la direction.

Le cahier des charges et la modélisation ne décrivent pas ces rappels : ils
viennent de la famille « alertes » des réglages de l'application (décision
du 2026-12-16), dont les valeurs sont lues ici à chaque passage. Le
traitement planifié ``rappeler_alertes`` (cadre socle/traitements.py) est
lancé chaque heure.

Règles retenues :

* **Quelles alertes.** Les alertes de stock ouvertes de type seuil minimal,
  seuil critique ou stock négatif. Le retard de validation a déjà sa propre
  relance horaire (stock/services/relance.py, RG-S6) : il n'est pas rappelé.
* **Rythme.** L'intervalle dépend du degré d'urgence, déduit du niveau
  ACTUEL du stock (comme le web, lib/seuils.ts) : sous le seuil minimal →
  « à surveiller » ; sous le seuil critique → « urgente » ; vide ou négatif →
  « immédiate ». Un stock critique qui tombe à zéro est donc rappelé plus
  souvent, sans qu'une seconde alerte soit ouverte.
* **Rang.** Le rang du rappel se déduit du temps écoulé depuis l'émission :
  rang = écoulé // intervalle. Un rappel part si aucune notification de
  l'alerte n'a été créée depuis le début de ce rang. Rejouer le traitement
  dans la même heure n'envoie rien de plus (idempotent).
* **Réponse.** Une alerte « répond » quand elle se ferme : le stock est
  remonté au-dessus de ses seuils (stock/services/projection.py). Lire la
  notification ne suffit pas, puisque le manque demeure.
* **Escalade.** Si elle est activée, la direction est prévenue une seule
  fois par alerte, quand le nombre de rappels réglé est dépassé
  (rang > nombre). Destinataires : les abonnés du type ALERTE_ESCALADEE
  (direction par défaut, réglable dans l'administration).

Les destinataires restent ceux des abonnements du type de l'alerte, limités
à leur périmètre (production.produire).
"""

from datetime import datetime, timedelta

from django.db import transaction
from django.utils import timezone

from domaines.notifications.constantes import ALERTE_ESCALADEE
from domaines.notifications.models import Notification
from domaines.notifications.services import production
from domaines.stock.constantes import (
    ALERTE_OUVERTE,
    ALERTE_SEUIL_CRITIQUE,
    ALERTE_SEUIL_MINIMAL,
    ALERTE_STOCK_NEGATIF,
    NIVEAU_CRITIQUE,
    NIVEAU_MINIMAL,
    NIVEAU_VIDE,
)
from domaines.stock.models import Alerte
from socle import reglages_application as reglages
from socle.evenements import EvenementMetier

TYPES_RAPPELES: tuple[str, ...] = (
    ALERTE_SEUIL_MINIMAL,
    ALERTE_SEUIL_CRITIQUE,
    ALERTE_STOCK_NEGATIF,
)

# Niveau du stock → réglage donnant l'intervalle de rappel de son urgence.
_REGLAGE_PAR_NIVEAU: dict[str, str] = {
    NIVEAU_MINIMAL: reglages.RAPPEL_SURVEILLANCE_H,
    NIVEAU_CRITIQUE: reglages.RAPPEL_URGENTE_H,
    NIVEAU_VIDE: reglages.RAPPEL_IMMEDIATE_H,
}


def intervalle(alerte: Alerte) -> timedelta | None:
    """Intervalle de rappel de l'alerte, ou None si le stock n'est plus sous
    un seuil (l'alerte va se fermer : rien à rappeler)."""
    if alerte.type_alerte == ALERTE_STOCK_NEGATIF:
        cle: str | None = reglages.RAPPEL_IMMEDIATE_H
    else:
        cle = _REGLAGE_PAR_NIVEAU.get(alerte.stock_courant.niveau_alerte)
    if cle is None:
        return None
    return timedelta(hours=reglages.entier(cle))


def _evenement(alerte: Alerte, code: str, message: str) -> EvenementMetier:
    magasin = alerte.stock_courant.seuil_stock.magasin
    return EvenementMetier(
        code=code,
        id_objet=alerte.pk,
        id_alerte=alerte.pk,
        id_chantier=magasin.chantier_id,
        id_magasin=magasin.pk,
        contexte={"message": message},
    )


def _rappeler(alerte: Alerte, debut_rang: datetime) -> bool:
    """Envoie le rappel du rang en cours s'il n'est pas déjà parti."""
    deja = Notification.objects.filter(
        alerte=alerte,
        type_notification_id=alerte.type_alerte,
        date_creation__gte=debut_rang,
    ).exists()
    if deja:
        return False
    message = f"Rappel : {alerte.message}"
    return bool(production.produire(_evenement(alerte, alerte.type_alerte, message)))


def _escalader(alerte: Alerte, nombre_rappels: int) -> bool:
    """Prévient la direction, une seule fois par alerte."""
    if Notification.objects.filter(alerte=alerte, type_notification_id=ALERTE_ESCALADEE).exists():
        return False
    message = f"Toujours sans réponse après {nombre_rappels} rappels : {alerte.message}"
    return bool(production.produire(_evenement(alerte, ALERTE_ESCALADEE, message)))


@transaction.atomic
def rappeler(maintenant: datetime | None = None) -> str:
    """Corps du traitement planifié ; rend son bilan."""
    maintenant = maintenant or timezone.now()
    escalade_active = reglages.booleen(reglages.ESCALADE_ACTIVE)
    nombre_rappels = reglages.entier(reglages.ESCALADE_APRES_RAPPELS)
    alertes = Alerte.objects.filter(
        statut=ALERTE_OUVERTE, type_alerte__in=TYPES_RAPPELES
    ).select_related("stock_courant__seuil_stock__magasin")
    rappels = escalades = 0
    for alerte in alertes:
        pas = intervalle(alerte)
        if pas is None:
            continue
        rang = (maintenant - alerte.date_emission) // pas
        if rang < 1:
            continue
        rappels += _rappeler(alerte, alerte.date_emission + rang * pas)
        if escalade_active and rang > nombre_rappels:
            escalades += _escalader(alerte, nombre_rappels)
    return f"{rappels} rappel(s) d'alerte, {escalades} escalade(s) à la direction."
