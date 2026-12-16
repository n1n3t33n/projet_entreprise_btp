"""Écritures du domaine « organisation du chantier » (EF-REF-01, EF-REF-02,
EF-REF-07 ; UC-3).

Les vues valident la forme des données (sérialiseurs) ; ces fonctions
appliquent les règles qui dépendent de la base : unicité des codes, une clé de
paramètre par chantier, valeur conforme à son type.
"""

from decimal import Decimal, InvalidOperation
from typing import Any

from django.db import transaction

from domaines.identite.constantes import AUDIT_MODIFICATION_REGLAGE, OBJET_REGLAGE
from domaines.identite.services import audit
from domaines.organisation import selecteurs
from domaines.organisation.constantes import (
    TYPE_VALEUR_BOOLEEN,
    TYPE_VALEUR_DECIMAL,
    TYPE_VALEUR_ENTIER,
)
from domaines.organisation.models import Chantier, ParametreApplication, ParametreChantier
from socle import reglages_application
from socle.api_outils import donnee_invalide, enregistrer


def chantier_cible(id_chantier: Any) -> Chantier:
    """Chantier visé par une saisie de paramètre. L'écran « Paramétrage » du
    web ne précise pas le chantier (I-35) : on prend le chantier unique du
    pilote, sinon on demande de le préciser."""
    if id_chantier:
        chantier = selecteurs.chantiers().filter(id_chantier=id_chantier).first()
        if chantier is None:
            raise donnee_invalide("chantier_id_chantier", "Ce chantier n'existe pas.")
        return chantier
    chantier = selecteurs.chantier_unique()
    if chantier is None:
        raise donnee_invalide("chantier_id_chantier", "Précisez le chantier concerné.")
    return chantier


def _verifier_valeur(type_valeur: str, valeur: str) -> None:
    """La valeur d'un paramètre doit être lisible dans son type : un seuil en
    heures qui ne serait pas un entier casserait la relance d'ET-2."""
    try:
        if type_valeur == TYPE_VALEUR_ENTIER:
            int(valeur)
        elif type_valeur == TYPE_VALEUR_DECIMAL:
            Decimal(valeur.replace(",", "."))
        elif type_valeur == TYPE_VALEUR_BOOLEEN and valeur.lower() not in {"true", "false"}:
            raise ValueError
    except (ValueError, InvalidOperation) as erreur:
        raise donnee_invalide("valeur", "La valeur ne correspond pas au type choisi.") from erreur


def enregistrer_parametre(
    parametre: ParametreChantier, donnees: dict[str, Any], id_chantier: Any
) -> ParametreChantier:
    """Crée ou modifie un paramètre de chantier (EF-REF-07). Une clé n'existe
    qu'une fois par chantier : la règle est tenue ici, le MPD n'ayant pas de
    contrainte d'unicité sur (chantier, cle)."""
    chantier = (
        parametre.chantier
        if not parametre._state.adding and not id_chantier
        else chantier_cible(id_chantier)
    )
    _verifier_valeur(donnees["type_valeur"], donnees["valeur"])
    doublon = selecteurs.parametres(str(chantier.pk)).filter(cle=donnees["cle"])
    if not parametre._state.adding:
        doublon = doublon.exclude(pk=parametre.pk)
    if doublon.exists():
        raise donnee_invalide("cle", "Ce paramètre existe déjà pour ce chantier.")
    return enregistrer(parametre, {**donnees, "chantier": chantier})


def _valeur_normalisee(reglage: ParametreApplication, valeur: str) -> str:
    """Valeur vérifiée (type puis bornes) et écrite sous une seule forme :
    « 08 » devient « 8 », « TRUE » devient « true »."""
    valeur = valeur.strip()
    _verifier_valeur(reglage.type_valeur, valeur)
    if reglage.type_valeur == TYPE_VALEUR_BOOLEEN:
        return valeur.lower()
    if reglage.type_valeur not in {TYPE_VALEUR_ENTIER, TYPE_VALEUR_DECIMAL}:
        return valeur
    entier = reglage.type_valeur == TYPE_VALEUR_ENTIER
    nombre = Decimal(int(valeur)) if entier else Decimal(valeur.replace(",", "."))
    if not nombre.is_finite():
        raise donnee_invalide("valeur", "La valeur ne correspond pas au type choisi.")
    if reglage.valeur_min is not None and nombre < reglage.valeur_min:
        raise donnee_invalide(
            "valeur", f"La valeur minimale est {reglage.valeur_min.normalize():f}."
        )
    if reglage.valeur_max is not None and nombre > reglage.valeur_max:
        raise donnee_invalide(
            "valeur", f"La valeur maximale est {reglage.valeur_max.normalize():f}."
        )
    return f"{nombre:f}"


@transaction.atomic
def regler_application(
    auteur: Any, reglage: ParametreApplication, valeur: str | None, adresse_ip: str | None
) -> ParametreApplication:
    """Change un réglage de l'application, ou revient à la valeur du serveur
    (``valeur`` vide). L'action est inscrite au journal d'audit (RG-D9) dans
    la même transaction."""
    reglage.valeur = None if valeur is None else _valeur_normalisee(reglage, valeur)
    reglage.save(update_fields=["valeur"])
    audit.consigner(auteur, AUDIT_MODIFICATION_REGLAGE, OBJET_REGLAGE, adresse_ip, reglage.cle)
    reglages_application.oublier()
    return reglage
