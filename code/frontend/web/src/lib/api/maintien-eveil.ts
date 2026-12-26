/*
  Maintien éveillé du serveur de démonstration.

  L'offre gratuite de l'hébergeur endort l'API après 15 minutes sans visite ;
  le premier écran ouvert après une pause attend alors son réveil (environ une
  demi-minute). Pendant une séance de démonstration, le site ouvert touche donc
  la route de vivacité à intervalle régulier, plus court que la mise en veille :
  le serveur ne s'endort pas tant qu'un onglet reste ouvert.

  Activé seulement sur le site de démonstration (`config/demo`) ; en
  production, le serveur ne dort jamais et ce module n'est pas lancé.
*/

import type { AxiosInstance } from 'axios'
import { reveillerServeur } from '@/lib/api/reveil'

/** Intervalle entre deux visites : 10 min, sous les 15 min de mise en veille. */
export const INTERVALLE_MAINTIEN_MS = 10 * 60_000

/**
 * Lance les visites régulières et rend la fonction qui les arrête.
 * Une visite sans réponse est sans conséquence : la suivante réessaie.
 */
export function demarrerMaintienEveil(
  client: AxiosInstance,
  intervalleMs: number = INTERVALLE_MAINTIEN_MS,
): () => void {
  const minuterie = setInterval(() => {
    void reveillerServeur(client)
  }, intervalleMs)
  return () => clearInterval(minuterie)
}
