/*
  Types du domaine « équipes et affectation du travail » (EF-REF-06), dérivés
  de MPD-1 (`equipe`, `membre_equipe`), CL-1 (`Equipe`, `MembreEquipe`) et
  MPD-5 / CL-5 (`fiche_route`, `ligne_fiche_route`).

  POINT DE MODÉLISATION, SIGNALÉ. Le modèle ne lie pas une étape à une équipe :
  `etape_travaux` (MPD-5) ne référence que le logement et l'étape-modèle. Le
  travail se rattache à une personne par la fiche de route, qui appartient à UN
  utilisateur. Affecter « à l'équipe » revient donc à affecter à l'un de ses
  membres (décision prise avec le porteur du projet).

  Qui fait quoi (arbitrage du 2026-12-22) : l'administrateur et le chef de
  chantier composent les équipes (EF-REF-06) ; le responsable technique et le
  chef de chantier affectent les étapes. Le serveur fait foi : les capacités
  viennent des permissions de la session (`config/capacites`).
*/

import type { LigneEtape } from '@/features/avancement/types/vues'

/** Équipe de terrain (MPD-1 `equipe`, CL-1 `Equipe`). */
export type Equipe = {
  id: string
  /** Repère de terrain, fixé à la création. */
  code: string
  libelle: string
  actif: boolean
  /** Appartenances en cours aujourd'hui. */
  nombreMembres: number
}

/**
 * Appartenance d'une personne à une équipe (MPD-1 `membre_equipe`, clé
 * composite utilisateur + équipe). Une appartenance se clôt par une date de
 * fin ; elle ne se supprime pas.
 */
export type MembreEquipe = {
  idUtilisateur: string
  idEquipe: string
  nom: string
  fonction: string
  estChefEquipe: boolean
  dateDebut: string
  dateFin: string | null
  /** Vrai si l'appartenance vaut aujourd'hui. */
  enCours: boolean
}

/** Compte pouvant rejoindre une équipe (liste de choix). */
export type CandidatEquipe = {
  idUtilisateur: string
  nom: string
  fonction: string
}

/** Saisie de création d'une équipe. */
export type SaisieEquipe = {
  code: string
  libelle: string
}

/** Saisie de modification d'une équipe (le code ne change pas). */
export type ModificationEquipe = {
  libelle: string
  actif: boolean
}

/** Ajout d'une personne à une équipe. */
export type SaisieMembre = {
  idUtilisateur: string
  estChefEquipe: boolean
}

/** Chef d'équipe, ou fin d'appartenance (date de fin). */
export type ModificationMembre = {
  estChefEquipe: boolean
  dateFin: string | null
}

/** Ligne d'une fiche de route : une étape confiée (MPD-5 `ligne_fiche_route`). */
export type LigneFicheAffectation = {
  idLigne: string
  ordre: number
  reportee: boolean
  motifReport: string | null
  etape: LigneEtape
}

/** Fiche de route d'un membre (MPD-5 `fiche_route`). */
export type FicheRouteAffectation = {
  idFiche: string
  idUtilisateur: string
  nomUtilisateur: string
  /** Cycle choisi par le paramètre du chantier (RG-A7). */
  typeCycle: 'jour' | 'semaine' | 'quinzaine' | 'logement'
  dateDebut: string
  dateFin: string | null
  statut: 'ouverte' | 'cloturee'
  lignes: LigneFicheAffectation[]
}

/**
 * Affectation d'étapes à un technicien (EF-AVA-02). Le serveur inscrit les
 * étapes sur la fiche du cycle en cours de ce technicien, et trace une
 * réaffectation (RG-A3).
 */
export type SaisieAffectation = {
  idTechnicien: string
  idsEtapes: string[]
  datePrevue: string | null
}
