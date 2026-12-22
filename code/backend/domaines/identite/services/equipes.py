"""Composition des équipes (EF-REF-06 ; MPD-1 ``equipe``, ``membre_equipe``).

Acteurs : administrateur et chef de chantier (profils ADM et CCH du cahier,
arbitrage du 2026-12-22) ; le droit précis vient de la matrice
(``api.equipes.creer`` / ``api.equipes.modifier``).

Règles appliquées ici :
  * le code d'une équipe est unique et ne change plus après la création :
    c'est le repère des équipes sur le terrain et dans les exports ;
  * une équipe désactivée garde son historique mais ne reçoit plus de
    membre ;
  * on ne supprime jamais une appartenance : on la clôt par une date de fin,
    pour garder la trace de qui encadrait qui (RG-A9 : le chef d'équipe
    déclare pour ses équipiers). La clé (utilisateur, équipe) du MPD n'admet
    qu'une ligne par personne et par équipe : un retour dans l'équipe rouvre
    cette ligne avec une nouvelle date de début ;
  * un acquéreur n'est jamais membre d'une équipe ;
  * toute modification est tracée au journal d'audit (RG-D9).
"""

from dataclasses import dataclass
from datetime import date
from typing import Any

from django.db import IntegrityError, transaction
from django.utils import timezone

from domaines.identite.constantes import (
    AUDIT_AJOUT_MEMBRE_EQUIPE,
    AUDIT_CREATION_EQUIPE,
    AUDIT_MODIFICATION_EQUIPE,
    AUDIT_MODIFICATION_MEMBRE_EQUIPE,
    OBJET_EQUIPE,
)
from domaines.identite.models import Equipe, MembreEquipe
from domaines.identite.selecteurs import equipes as selecteur
from domaines.identite.services import audit
from socle.erreurs import ErreurApi


@dataclass(frozen=True)
class SaisieMembre:
    id_utilisateur: Any
    est_chef_equipe: bool
    date_debut: date | None


def _introuvable() -> ErreurApi:
    return ErreurApi(statut=404, motif="INTROUVABLE", message="Cette équipe est introuvable.")


def _equipe(id_equipe: Any) -> Equipe:
    equipe = selecteur.par_id(id_equipe)
    if equipe is None:
        raise _introuvable()
    return equipe


def _relire(id_equipe: Any, id_utilisateur: Any) -> MembreEquipe:
    """L'appartenance telle qu'enregistrée, avec le compte (pour la réponse)."""
    membre = selecteur.appartenance(id_equipe, id_utilisateur)
    if membre is None:  # écrite juste avant, dans la même transaction
        raise _introuvable()
    return membre


@transaction.atomic
def creer(auteur: Any, code: str, libelle: str, adresse_ip: str | None) -> Equipe:
    code = code.strip().upper()
    if Equipe.objects.filter(code=code).exists():
        raise ErreurApi(
            statut=409, motif="CODE_DEJA_PRIS", message="Une équipe porte déjà ce code."
        )
    try:
        with transaction.atomic():
            equipe = Equipe.objects.create(code=code, libelle=libelle.strip())
    except IntegrityError as erreur:  # course entre deux créations du même code
        raise ErreurApi(
            statut=409, motif="CODE_DEJA_PRIS", message="Une équipe porte déjà ce code."
        ) from erreur
    audit.consigner(auteur, AUDIT_CREATION_EQUIPE, OBJET_EQUIPE, adresse_ip, equipe.pk)
    return equipe


@transaction.atomic
def modifier(
    auteur: Any, id_equipe: Any, libelle: str, actif: bool, adresse_ip: str | None
) -> Equipe:
    equipe = _equipe(id_equipe)
    equipe.libelle = libelle.strip()
    equipe.actif = actif
    equipe.save(update_fields=["libelle", "actif"])
    audit.consigner(auteur, AUDIT_MODIFICATION_EQUIPE, OBJET_EQUIPE, adresse_ip, equipe.pk)
    return equipe


@transaction.atomic
def ajouter_membre(
    auteur: Any, id_equipe: Any, saisie: SaisieMembre, adresse_ip: str | None
) -> MembreEquipe:
    equipe = _equipe(id_equipe)
    if not equipe.actif:
        raise ErreurApi(
            statut=409,
            motif="EQUIPE_INACTIVE",
            message="Cette équipe est désactivée : réactivez-la avant d'y ajouter un membre.",
        )
    if not selecteur.candidats().filter(pk=saisie.id_utilisateur).exists():
        raise ErreurApi(
            statut=400,
            motif="MEMBRE_INVALIDE",
            message="Ce compte ne peut pas rejoindre une équipe (inactif ou acquéreur).",
        )
    debut = saisie.date_debut or timezone.localdate()
    existante = selecteur.appartenance(equipe.pk, saisie.id_utilisateur)
    if existante is not None and (existante.date_fin is None or existante.date_fin >= debut):
        raise ErreurApi(
            statut=409, motif="DEJA_MEMBRE", message="Cette personne fait déjà partie de l'équipe."
        )
    if existante is None:
        MembreEquipe.objects.create(
            equipe=equipe,
            utilisateur_id=saisie.id_utilisateur,
            est_chef_equipe=saisie.est_chef_equipe,
            date_debut=debut,
        )
    else:
        # Retour dans l'équipe : la ligne unique (MPD) est rouverte.
        MembreEquipe.objects.filter(equipe=equipe, utilisateur_id=saisie.id_utilisateur).update(
            est_chef_equipe=saisie.est_chef_equipe, date_debut=debut, date_fin=None
        )
    audit.consigner(auteur, AUDIT_AJOUT_MEMBRE_EQUIPE, OBJET_EQUIPE, adresse_ip, equipe.pk)
    return _relire(equipe.pk, saisie.id_utilisateur)


@transaction.atomic
def modifier_membre(
    auteur: Any,
    id_equipe: Any,
    id_utilisateur: Any,
    est_chef_equipe: bool,
    date_fin: date | None,
    adresse_ip: str | None,
) -> MembreEquipe:
    """Nommer ou retirer le chef d'équipe, ou clore l'appartenance (date de
    fin). Rouvrir une appartenance close passe par ``ajouter_membre``."""
    equipe = _equipe(id_equipe)
    membre = selecteur.appartenance(equipe.pk, id_utilisateur)
    if membre is None:
        raise ErreurApi(
            statut=404, motif="INTROUVABLE", message="Cette personne n'est pas dans l'équipe."
        )
    if date_fin is not None and date_fin < membre.date_debut:
        raise ErreurApi(
            statut=400,
            motif="DATES_INCOHERENTES",
            message="La date de fin précède la date d'arrivée dans l'équipe.",
        )
    MembreEquipe.objects.filter(equipe=equipe, utilisateur_id=id_utilisateur).update(
        est_chef_equipe=est_chef_equipe, date_fin=date_fin
    )
    audit.consigner(auteur, AUDIT_MODIFICATION_MEMBRE_EQUIPE, OBJET_EQUIPE, adresse_ip, equipe.pk)
    return _relire(equipe.pk, id_utilisateur)
