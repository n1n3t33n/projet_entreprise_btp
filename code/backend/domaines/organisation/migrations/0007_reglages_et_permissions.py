"""Organisation 0007 — réglages de l'application et leurs permissions (données).

``valeur`` reste NULL : la valeur du serveur s'applique tant que
l'administrateur n'a rien changé. Les bornes protègent d'une saisie qui
rendrait l'application inutilisable ; le verrou mobile ne descend pas sous
2 jours, car le jeton n'est renouvelé qu'après 24 heures.
"""

from typing import Any

from django.db import migrations

from socle import permissions_donnees

PERMISSIONS = [
    ("api", "reglages", "LIRE", "Consulter les réglages de l'application"),
    ("api", "reglages", "MODIFIER", "Modifier les réglages de l'application"),
]

R, A, S, C = "RAFRAICHISSEMENT", "ALERTES", "SESSIONS", "CONSERVATION"

# (clé, famille, type, minimum, maximum, unité, libellé)
REGLAGES: list[tuple[str, str, str, int | None, int | None, str | None, str]] = [
    ("compteur_notifications_s", R, "ENTIER", 15, 900, "s", "Actualisation des notifications"),
    (
        "synchro_auto_mobile_min",
        R,
        "ENTIER",
        5,
        240,
        "min",
        "Synchronisation automatique du mobile",
    ),
    ("rappel_surveillance_h", A, "ENTIER", 1, 168, "h", "Rappel d'une alerte à surveiller"),
    ("rappel_urgente_h", A, "ENTIER", 1, 72, "h", "Rappel d'une alerte urgente"),
    ("rappel_immediate_h", A, "ENTIER", 1, 24, "h", "Rappel d'une alerte immédiate"),
    ("escalade_active", A, "BOOLEEN", None, None, None, "Prévenir la direction sans réponse"),
    (
        "escalade_apres_rappels",
        A,
        "ENTIER",
        1,
        10,
        "rappels",
        "Rappels avant de prévenir la direction",
    ),
    ("message_bref_s", A, "ENTIER", 2, 20, "s", "Durée d'affichage des messages brefs"),
    ("session_web_h", S, "ENTIER", 1, 24, "h", "Durée d'une session web"),
    ("verrou_mobile_j", S, "ENTIER", 2, 30, "j", "Durée d'utilisation du mobile sans connexion"),
    (
        "tentatives_connexion_min",
        S,
        "ENTIER",
        3,
        30,
        "par minute",
        "Tentatives de connexion par compte",
    ),
    ("conservation_notifs_lues_j", C, "ENTIER", 7, 365, "j", "Conservation des notifications lues"),
    ("lignes_par_page", C, "ENTIER", 5, 100, "lignes", "Lignes par page dans les listes"),
]


def declarer(apps: Any, schema_editor: Any) -> None:
    ParametreApplication = apps.get_model("organisation", "ParametreApplication")
    for cle, famille, type_valeur, mini, maxi, unite, libelle in REGLAGES:
        ParametreApplication.objects.update_or_create(
            cle=cle,
            defaults={
                "famille": famille,
                "type_valeur": type_valeur,
                "valeur_min": mini,
                "valeur_max": maxi,
                "unite": unite,
                "libelle": libelle,
            },
        )
    permissions_donnees.declarer(apps, PERMISSIONS)


def retirer(apps: Any, schema_editor: Any) -> None:
    permissions_donnees.retirer(apps, PERMISSIONS)
    ParametreApplication = apps.get_model("organisation", "ParametreApplication")
    ParametreApplication.objects.filter(cle__in=[ligne[0] for ligne in REGLAGES]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("organisation", "0006_parametre_application"),
        ("identite", "0004_referentiel_droits"),
    ]

    operations = [migrations.RunPython(declarer, retirer)]
