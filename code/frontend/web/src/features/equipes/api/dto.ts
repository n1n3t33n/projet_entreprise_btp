/*
  Contrats de transport du module « équipes » (MPD-1 `equipe`, `membre_equipe` ;
  MPD-5 `fiche_route`, `ligne_fiche_route`), tels que les servent
  `domaines/identite/api` et `domaines/avancement/api`. `snake_case`,
  énumérations en `UPPER_SNAKE`. Rien de ce fichier ne sort du dossier `api`.
*/

import type { LigneEtapeDto } from '@/features/avancement/api/dto'

export type EquipeDto = {
  id_equipe: string
  code: string
  libelle: string
  actif: boolean
  nombre_membres: number
}

export type MembreEquipeDto = {
  utilisateur_id_utilisateur: string
  equipe_id_equipe: string
  /** Jointure de lecture : nom complet du membre. */
  nom_utilisateur: string
  /** Jointure de lecture : fonction du membre. */
  fonction: string | null
  est_chef_equipe: boolean
  date_debut: string
  date_fin: string | null
  en_cours: boolean
}

export type CandidatEquipeDto = {
  id_utilisateur: string
  nom_utilisateur: string
  fonction: string | null
}

/** `UPPER_SNAKE` (MPD-5 `fiche_route.type_cycle`, « LOGEMENT » ajouté par H9). */
export type TypeCycleDb = 'JOUR' | 'SEMAINE' | 'QUINZAINE' | 'LOGEMENT'

/** `UPPER_SNAKE` (MPD-5 `fiche_route.statut`). */
export type StatutFicheDb = 'OUVERTE' | 'CLOTUREE'

export type LigneFicheDto = {
  id_ligne: string
  ordre: number
  reportee: boolean
  motif_report: string | null
  etape: LigneEtapeDto
}

export type FicheRouteDto = {
  id_fiche: string
  type_cycle: TypeCycleDb
  date_debut: string
  date_fin: string | null
  statut: StatutFicheDb
  date_cloture: string | null
  utilisateur_id_utilisateur: string
  nom_technicien: string
  lignes: LigneFicheDto[]
}
