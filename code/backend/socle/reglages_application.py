"""Réglages de l'application modifiables par l'administrateur.

La table ``parametre_application`` (MPD-2, domaine organisation) garde les
valeurs que l'administrateur a changées. Le socle ne connaît pas ce domaine :
c'est lui qui s'inscrit au démarrage (``declarer_source``), et tous les autres
lisent leurs réglages ici.

Ordre de priorité : la valeur saisie par l'administrateur ; sinon la valeur
par défaut du serveur, lue dans les réglages Django (donc dans le ``.env``) ou
fixée ci-dessous. Une installation où personne n'a rien changé se comporte
exactement comme avant l'arrivée de cette table.
"""

from collections.abc import Callable, Mapping

from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from rest_framework.settings import api_settings

COMPTEUR_NOTIFICATIONS_S = "compteur_notifications_s"
SYNCHRO_AUTO_MOBILE_MIN = "synchro_auto_mobile_min"
RAPPEL_SURVEILLANCE_H = "rappel_surveillance_h"
RAPPEL_URGENTE_H = "rappel_urgente_h"
RAPPEL_IMMEDIATE_H = "rappel_immediate_h"
ESCALADE_ACTIVE = "escalade_active"
ESCALADE_APRES_RAPPELS = "escalade_apres_rappels"
MESSAGE_BREF_S = "message_bref_s"
SESSION_WEB_H = "session_web_h"
VERROU_MOBILE_J = "verrou_mobile_j"
TENTATIVES_CONNEXION_MIN = "tentatives_connexion_min"
CONSERVATION_NOTIFS_LUES_J = "conservation_notifs_lues_j"
LIGNES_PAR_PAGE = "lignes_par_page"
PLUSIEURS_CHEFS_EQUIPE = "plusieurs_chefs_equipe"

_CLE_CACHE = "reglages_application:valeurs"
# Filet de sécurité : l'écriture vide déjà le cache, partagé par les processus.
_DUREE_CACHE_S = 60

_SECONDES_PAR_PERIODE = {"s": 1, "m": 60, "h": 3600, "d": 86400}


def _tentatives_par_minute() -> str:
    """Taux DRF du serveur (« 10/min », « 100/h ») ramené à la minute."""
    taux = api_settings.DEFAULT_THROTTLE_RATES["connexion_identifiant"]
    nombre, periode = str(taux).split("/")
    return str(max(1, round(int(nombre) * 60 / _SECONDES_PAR_PERIODE[periode[0]])))


# Valeur par défaut de chaque réglage, en texte comme dans la table.
DEFAUTS: Mapping[str, Callable[[], str]] = {
    COMPTEUR_NOTIFICATIONS_S: lambda: "60",
    SYNCHRO_AUTO_MOBILE_MIN: lambda: "15",
    RAPPEL_SURVEILLANCE_H: lambda: "24",
    RAPPEL_URGENTE_H: lambda: "6",
    RAPPEL_IMMEDIATE_H: lambda: "2",
    ESCALADE_ACTIVE: lambda: "false",
    ESCALADE_APRES_RAPPELS: lambda: "3",
    MESSAGE_BREF_S: lambda: "5",
    SESSION_WEB_H: lambda: str(settings.JETON_DUREE_WEB_HEURES),
    VERROU_MOBILE_J: lambda: str(settings.JETON_DUREE_MOBILE_JOURS),
    TENTATIVES_CONNEXION_MIN: _tentatives_par_minute,
    CONSERVATION_NOTIFS_LUES_J: lambda: str(settings.CONSERVATION_NOTIFICATIONS_LUES_JOURS),
    LIGNES_PAR_PAGE: lambda: "12",
    # Oui par défaut : le cahier ne limite pas le nombre de chefs d'équipe
    # (EF-REF-06) ; l'entreprise peut n'en vouloir qu'un (2026-12-22).
    PLUSIEURS_CHEFS_EQUIPE: lambda: "true",
}

# Réglages déjà enregistrables mais que rien ne lit encore : l'écran le dit à
# l'administrateur. Retirer la clé d'ici quand la fonction est branchée.
# Vide depuis F-14 : le mobile règle sa synchronisation automatique sur
# SYNCHRO_AUTO_MOBILE_MIN.
SANS_EFFET: frozenset[str] = frozenset()

# Réglages transmis au web et au mobile. Les autres (limite de tentatives,
# conservation…) ne regardent que le serveur et l'administrateur.
POUR_LES_APPLICATIONS: tuple[str, ...] = (
    COMPTEUR_NOTIFICATIONS_S,
    SYNCHRO_AUTO_MOBILE_MIN,
    MESSAGE_BREF_S,
    VERROU_MOBILE_J,
    LIGNES_PAR_PAGE,
)

Source = Callable[[], dict[str, str]]
_sources: list[Source] = []


def declarer_source(source: Source) -> None:
    """Inscrit la lecture des valeurs saisies (``{clé: valeur}``)."""
    _sources[:] = [source]


def _valeurs_saisies() -> dict[str, str]:
    valeurs: dict[str, str] | None = cache.get(_CLE_CACHE)
    if valeurs is None:
        valeurs = _sources[0]() if _sources else {}
        cache.set(_CLE_CACHE, valeurs, _DUREE_CACHE_S)
    return valeurs


def oublier() -> None:
    """À appeler après une écriture : la nouvelle valeur est lue dès que la
    transaction est validée, par tous les processus."""
    transaction.on_commit(lambda: cache.delete(_CLE_CACHE))


def valeur_saisie(cle: str) -> str | None:
    """Valeur choisie par l'administrateur, ou None s'il n'a rien changé."""
    return _valeurs_saisies().get(cle)


def valeur(cle: str) -> str:
    """Valeur en vigueur, en texte."""
    saisie = valeur_saisie(cle)
    return saisie if saisie is not None else DEFAUTS[cle]()


def entier(cle: str) -> int:
    """Valeur en vigueur d'un réglage entier."""
    return int(valeur(cle))


def booleen(cle: str) -> bool:
    """Valeur en vigueur d'un réglage oui/non (enregistré « true » ou « false »)."""
    return valeur(cle).lower() == "true"


def valeurs_pour_les_applications() -> dict[str, str]:
    """Réglages utiles au web et au mobile."""
    return {cle: valeur(cle) for cle in POUR_LES_APPLICATIONS}
