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

/**
 * Phrase à montrer à la personne quand une requête échoue, de la plus précise
 * à la plus générale : la raison donnée pour un champ (« Le fichier est
 * vide. »), sinon le message du serveur (un refus 409 explique déjà la règle
 * métier), sinon le message technique.
 */
export function messageErreurApi(erreur: unknown): string | undefined {
  const corps = corpsErreurApi(erreur)
  const raisons = Object.values(corps?.details ?? {}).flat()
  if (raisons.length > 0) {
    return raisons.join(' ')
  }
  if (corps?.message) {
    return corps.message
  }
  return erreur instanceof Error ? erreur.message : undefined
}
