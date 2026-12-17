/*
  Tutoriel de démarrage : visite guidée et missions.

  Le contenu est une donnée (config/parcours), jamais du code d'écran : ajouter
  une étape ou une mission ne demande de toucher à aucun composant.
*/

import type { IdEcran } from '@/config/navigation'

/** Endroit de l'application où une étape ou une mission se passe. */
export type Emplacement = {
  ecran: IdEcran
  /** Sous-section de l'écran (config/sous-sections) ; la première par défaut. */
  section?: string
}

export type EtapeVisite = {
  id: string
  titre: string
  texte: string
  /** Écran à ouvrir. Absent : l'étape s'affiche sur l'écran en cours. */
  lieu?: Emplacement
  /** Valeur de l'attribut `data-visite` de la zone à éclairer. */
  repere?: string
}

export type Mission = {
  id: string
  titre: string
  aide: string
  lieu: Emplacement
}

export type ParcoursRole = {
  etapes: readonly EtapeVisite[]
  missions: readonly Mission[]
}

/** Ce que l'application retient du tutoriel pour un compte, sur ce navigateur. */
export type Progression = {
  /** Vrai dès que la visite a été terminée ou passée : elle ne s'ouvre plus seule. */
  visiteVue: boolean
  /** Identifiants des missions cochées. */
  missions: readonly string[]
}
