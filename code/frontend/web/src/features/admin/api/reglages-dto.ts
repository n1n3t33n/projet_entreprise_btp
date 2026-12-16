/* Contrat de transport des réglages (`GET /parametrage/application`). */

export type ReglageApplicationDto = {
  cle: string
  famille: string
  type_valeur: string
  valeur: string
  valeur_defaut: string
  personnalise: boolean
  /** Bornes en `numeric(14,3)`, transportées en texte. */
  valeur_min: string | null
  valeur_max: string | null
  unite: string | null
  libelle: string
  sans_effet: boolean
}
