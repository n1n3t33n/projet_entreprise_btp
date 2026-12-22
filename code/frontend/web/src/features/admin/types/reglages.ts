/* Réglages de l'application, tels que l'écran d'administration les manipule. */

export const FAMILLES_REGLAGE = [
  'rafraichissement',
  'alertes',
  'sessions',
  'conservation',
  'organisation',
] as const

export type FamilleReglage = (typeof FAMILLES_REGLAGE)[number]

export type ReglageApplication = {
  cle: string
  famille: FamilleReglage
  type: 'entier' | 'decimal' | 'booleen' | 'texte'
  /** Valeur en vigueur. */
  valeur: string
  /** Valeur du serveur, appliquée tant que l'administrateur n'a rien changé. */
  valeurDefaut: string
  /** Vrai si l'administrateur a changé la valeur du serveur. */
  personnalise: boolean
  minimum: number | null
  maximum: number | null
  unite: string | null
  libelle: string
  /** Vrai si la fonction réglée n'est pas encore en service. */
  sansEffet: boolean
}
