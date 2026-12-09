/*
  Règle d'affichage d'une attente, en fonction de sa durée.

  Une attente courte ne montre rien : un indicateur qui apparaît puis
  disparaît aussitôt donne l'impression d'un écran qui « saute ». Au-delà de
  deux secondes, un indicateur simple rassure : l'application travaille. Au-delà
  de cinq secondes, une phrase explique ce qui se passe, car un indicateur seul
  ne suffit plus à faire patienter.

  Cette règle est une fonction pure, sans React : elle se teste seule et reste
  la même pour tous les écrans. Les seuils sont réunis ici pour n'être changés
  qu'à un seul endroit.
*/

/** En dessous de ce délai, rien n'est affiché pendant l'attente. */
export const SEUIL_INDICATEUR_MS = 2000

/** Au-delà de ce délai, une phrase accompagne l'indicateur. */
export const SEUIL_MESSAGE_MS = 5000

/** Intervalle entre deux phrases d'attente, au-delà du second seuil. */
export const INTERVALLE_MESSAGE_MS = 3000

/**
 * Palier d'une attente :
 * - `silence` : moins de 2 s, rien n'est montré ;
 * - `indicateur` : de 2 à 5 s, un indicateur simple ;
 * - `message` : plus de 5 s, l'indicateur et une phrase qui évolue.
 */
export type PalierAttente = 'silence' | 'indicateur' | 'message'

/** Palier correspondant à une durée d'attente écoulée, en millisecondes. */
export function palierPourDuree(dureeMs: number): PalierAttente {
  if (dureeMs < SEUIL_INDICATEUR_MS) {
    return 'silence'
  }
  if (dureeMs < SEUIL_MESSAGE_MS) {
    return 'indicateur'
  }
  return 'message'
}

/**
 * Rang de la phrase d'attente à afficher, au-delà du second seuil.
 *
 * Les phrases défilent toutes les trois secondes puis la dernière reste
 * affichée : on ne revient pas à « Chargement en cours » après avoir dit
 * « La connexion semble lente », ce qui serait contradictoire.
 *
 * @param dureeMs durée écoulée depuis le début de l'attente
 * @param nombreMessages nombre de phrases disponibles
 */
export function rangMessage(dureeMs: number, nombreMessages: number): number {
  if (nombreMessages <= 0 || dureeMs < SEUIL_MESSAGE_MS) {
    return 0
  }
  const rang = Math.floor((dureeMs - SEUIL_MESSAGE_MS) / INTERVALLE_MESSAGE_MS)
  return Math.min(rang, nombreMessages - 1)
}
