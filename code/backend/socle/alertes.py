"""Alertes techniques par courriel (exigence 6.7).

Une alerte prévient l'exploitant qu'il faut intervenir : base injoignable,
rafale d'erreurs serveur, traitement planifié en échec, paramètre de chantier
manquant (Q-F, utilisé à partir de B3). Ce n'est pas une notification métier :
celles-là passeront par ``type_notification`` (B6).

Règles :
  * au plus UNE alerte par type et par intervalle (``ALERTES_INTERVALLE_
    MINUTES``, 15 par défaut), pour ne pas noyer la boîte de réception pendant
    une panne ;
  * destinataires, serveur SMTP et seuils viennent de l'environnement ; sans
    destinataire, l'alerte est seulement journalisée ;
  * une alerte ne fait jamais échouer la requête ou le traitement qui la
    déclenche : un échec d'envoi est journalisé, puis oublié ;
  * le message ne contient aucun secret (il passe par le masquage des
    journaux) ni de donnée personnelle.

DETTE (v0.2) : l'anti-répétition s'appuie sur le cache local, donc vaut par
processus. Avec plusieurs processus, chacun peut envoyer sa propre alerte.
"""

import logging
import time

from django.conf import settings
from django.core.cache import cache
from django.core.mail import send_mail
from django.db import DatabaseError

from socle.journalisation.masquage import masquer_texte

journal = logging.getLogger("chantiersync.alertes")

# Repli de l'anti-répétition quand le cache partagé (en base) est injoignable :
# type d'alerte -> instant (horloge monotone) du dernier envoi par ce processus.
_derniers_envois_locaux: dict[str, float] = {}

# Types d'alerte connus du socle ; un domaine peut en employer d'autres.
BASE_INJOIGNABLE = "BASE_INJOIGNABLE"
ERREURS_SERVEUR = "ERREURS_SERVEUR"
TRAITEMENT_EN_ECHEC = "TRAITEMENT_EN_ECHEC"
PARAMETRE_MANQUANT = "PARAMETRE_MANQUANT"

PREFIXE_SUJET = "[ChantierSync] "


def parametre_manquant(id_chantier: object, cle: str, repli: str) -> bool:
    """Alerte PARAMETRE_MANQUANT commune aux domaines (Q-F, Q-R, Q-Z) :
    ``repli`` dit ce que le serveur fait en attendant."""
    return alerter(
        PARAMETRE_MANQUANT,
        "Paramètre de chantier manquant",
        f"Le paramètre « {cle} » n'est pas défini pour le chantier {id_chantier}. "
        f"{repli} Renseignez-le dans l'écran Paramétrage.",
    )


def _premiere_dans_l_intervalle(type_alerte: str, intervalle: int) -> bool:
    """Verrou anti-rafale : vrai si aucune alerte de ce type n'est partie
    dans l'intervalle.

    Le cache partagé est une table de la base (``django_cache``) : quand la
    base tombe, il tombe avec elle, alors que c'est justement le moment de
    prévenir. On se replie alors sur une mémoire propre au processus, moins
    précise (chaque processus peut envoyer la sienne) mais qui n'empêche ni
    l'alerte ni la réponse de l'appelant."""
    try:
        # « add » n'écrit que si la clé est absente : c'est le verrou partagé.
        return bool(cache.add(f"alerte:{type_alerte}", True, timeout=intervalle))
    except DatabaseError:
        journal.warning("cache partagé indisponible", extra={"type_alerte": type_alerte})
    maintenant = time.monotonic()
    dernier = _derniers_envois_locaux.get(type_alerte)
    if dernier is not None and maintenant - dernier < intervalle:
        return False
    _derniers_envois_locaux[type_alerte] = maintenant
    return True


def alerter(type_alerte: str, sujet: str, message: str) -> bool:
    """Envoie l'alerte si aucune du même type n'est partie dans l'intervalle.
    Rend vrai si l'alerte a été émise (journalisée, et envoyée s'il y a des
    destinataires)."""
    intervalle = settings.ALERTES_INTERVALLE_MINUTES * 60
    if not _premiere_dans_l_intervalle(type_alerte, intervalle):
        return False
    message = masquer_texte(message)
    journal.error("alerte technique", extra={"type_alerte": type_alerte, "detail": sujet})
    destinataires = settings.ALERTES_DESTINATAIRES
    if not destinataires:
        return True
    try:
        send_mail(
            PREFIXE_SUJET + sujet,
            message,
            settings.ALERTES_EXPEDITEUR,
            destinataires,
            fail_silently=False,
        )
    except Exception:  # noqa: BLE001 — l'alerte ne doit jamais casser l'appelant
        journal.exception("envoi de l'alerte impossible", extra={"type_alerte": type_alerte})
    return True
