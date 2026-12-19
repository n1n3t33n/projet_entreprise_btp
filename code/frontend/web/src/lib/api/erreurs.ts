/*
  Lecture du corps d'erreur commun de l'API.

  Le serveur répond à toute erreur par un même corps : un code stable pour le
  programme (`motif`), une phrase pour la personne (`message`) et, pour une
  saisie refusée, les raisons champ par champ (`details`). Un écran s'en sert
  pour afficher la vraie raison plutôt qu'un « Request failed with status 400 ».

  Module sans dépendance à la configuration de Vite : la simulation et les
  tests l'importent aussi.
*/

import axios from 'axios'

export type ErreurApiDto = {
  motif?: string
  message?: string
  details?: Record<string, string[]>
}

/** Corps d'erreur renvoyé par le serveur, ou `null` (réseau coupé, délai dépassé…). */
export function corpsErreurApi(erreur: unknown): ErreurApiDto | null {
  if (!axios.isAxiosError(erreur)) {
    return null
  }
  const donnees: unknown = erreur.response?.data
  return donnees !== null && typeof donnees === 'object' ? (donnees as ErreurApiDto) : null
}
