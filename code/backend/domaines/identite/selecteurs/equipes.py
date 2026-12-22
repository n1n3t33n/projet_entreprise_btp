"""Lecture des équipes (EF-REF-06) : qui encadre qui, et la composition
servie à l'écran « Équipes » du web."""

from typing import Any

from django.db.models import Count, Q, QuerySet
from django.utils import timezone

from domaines.identite.constantes import ROLE_ACQUEREUR, STATUT_UTILISATEUR_ACTIF
from domaines.identite.models import Equipe, MembreEquipe, Utilisateur


def _actives(jour: Any) -> Q:
    """Appartenances en cours au jour donné (date de fin incluse)."""
    return Q(date_debut__lte=jour) & (Q(date_fin__isnull=True) | Q(date_fin__gte=jour))


def chefs_de(utilisateur: Any) -> set[Any]:
    """Identifiants des chefs des équipes actives dont l'utilisateur est
    membre aujourd'hui (RG-A3, RG-A9 : le chef d'équipe peut déclarer pour
    ses équipiers)."""
    actives = _actives(timezone.localdate())
    equipes = MembreEquipe.objects.filter(actives, utilisateur=utilisateur).values("equipe_id")
    return set(
        MembreEquipe.objects.filter(actives, equipe_id__in=equipes, est_chef_equipe=True)
        .exclude(utilisateur=utilisateur)
        .values_list("utilisateur_id", flat=True)
    )


def lister() -> QuerySet[Equipe]:
    """Toutes les équipes, actives d'abord, avec leur nombre de membres en
    cours (aujourd'hui)."""
    en_cours = Q(membres__date_debut__lte=timezone.localdate()) & (
        Q(membres__date_fin__isnull=True) | Q(membres__date_fin__gte=timezone.localdate())
    )
    return Equipe.objects.annotate(nombre_membres=Count("membres", filter=en_cours)).order_by(
        "-actif", "code"
    )


def par_id(id_equipe: Any) -> Equipe | None:
    return Equipe.objects.filter(id_equipe=id_equipe).first()


def membres(id_equipe: Any) -> QuerySet[MembreEquipe]:
    """Membres d'une équipe, historique compris : appartenances en cours
    d'abord (chef en tête), puis les appartenances closes."""
    return (
        MembreEquipe.objects.filter(equipe_id=id_equipe)
        .select_related("utilisateur")
        .order_by("date_fin", "-est_chef_equipe", "utilisateur__nom", "utilisateur__prenom")
    )


def appartenance(id_equipe: Any, id_utilisateur: Any) -> MembreEquipe | None:
    return (
        MembreEquipe.objects.filter(equipe_id=id_equipe, utilisateur_id=id_utilisateur)
        .select_related("utilisateur")
        .first()
    )


def autre_chef_en_poste(id_equipe: Any, id_utilisateur: Any) -> MembreEquipe | None:
    """Un chef d'équipe en poste aujourd'hui, autre que cette personne."""
    return (
        MembreEquipe.objects.filter(
            _actives(timezone.localdate()), equipe_id=id_equipe, est_chef_equipe=True
        )
        .exclude(utilisateur_id=id_utilisateur)
        .select_related("utilisateur")
        .first()
    )


def candidats() -> QuerySet[Utilisateur]:
    """Comptes actifs pouvant rejoindre une équipe : tout le personnel du
    chantier, y compris les membres sans accès à l'application, mais jamais
    un acquéreur (un client n'est pas un membre d'équipe)."""
    return (
        Utilisateur.objects.filter(statut=STATUT_UTILISATEUR_ACTIF)
        .exclude(affectations__role_id=ROLE_ACQUEREUR)
        .order_by("nom", "prenom")
    )
