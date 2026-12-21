"""Lecture des comptes (EF-AUT-01, EF-AUT-02)."""

from typing import Any

from django.db.models import OuterRef, QuerySet, Subquery

from domaines.identite.models import AffectationRole, Utilisateur
from domaines.identite.services.droits import affectations_actives
from domaines.organisation.models import Acquereur


def lister() -> QuerySet[Utilisateur]:
    """Tous les comptes, par nom puis prénom (écran « Comptes » du web)."""
    return Utilisateur.objects.order_by("nom", "prenom")


def affectation_principale(utilisateur: Any) -> AffectationRole | None:
    """Affectation active la plus récente : c'est elle que décrit le contrat
    ``UtilisateurDto`` (role_code_role, perimetre_id_perimetre). Le modèle en
    permet plusieurs (EF-AUT-02) ; les autres sont servies par /auth/moi."""
    return affectations_actives(utilisateur).first()


def par_identifiant(identifiant: str) -> Utilisateur | None:
    """Un compte par son identifiant de connexion (démonstration, import)."""
    return Utilisateur.objects.filter(identifiant=identifiant).first()


def acquereurs_a_rattacher() -> QuerySet[Acquereur]:
    """Acquéreurs, par numéro de logement, avec le compte qui leur est
    rattaché (``id_compte``, nul s'il n'y en a pas) : liste de choix de
    l'écran « Comptes » pour un compte acquéreur (Q-AY, RG-D10)."""
    compte = Utilisateur.objects.filter(acquereur=OuterRef("pk")).values("pk")[:1]
    return (
        Acquereur.objects.select_related("logement")
        .annotate(id_compte=Subquery(compte))
        .order_by("logement__numero")
    )
