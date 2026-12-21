/*
  Notification adressée au compte connecté (CL-8 `Notification`, EF-NOT-01),
  telle que les écrans la manipulent.
*/

export type Notification = {
  idNotification: string
  /** Type du catalogue : ETAPE_BLOQUEE, SEUIL_CRITIQUE, RAPPORT_HEBDOMADAIRE… */
  codeType: string
  libelleType: string
  message: string
  dateCreation: string
  estLue: boolean
  /** Objet en cause (étape, mouvement, anomalie…), s'il y en a un. */
  idObjet: string | null
}
