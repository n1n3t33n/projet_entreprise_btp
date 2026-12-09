/*
  Préférence « réduire les animations » du système, suivie en direct.

  Le CSS la respecte déjà (index.css) ; ce crochet sert aux animations pilotées
  en JavaScript, comme l'entrée des graphiques, qui ne passent pas par une
  feuille de style.
*/

import { useSyncExternalStore } from 'react'

const REQUETE = '(prefers-reduced-motion: reduce)'

function abonner(rappel: () => void): () => void {
  const media = window.matchMedia(REQUETE)
  media.addEventListener('change', rappel)
  return () => media.removeEventListener('change', rappel)
}

function lire(): boolean {
  return window.matchMedia(REQUETE).matches
}

/** Vrai si l'utilisateur a demandé de réduire les animations. */
export function useMouvementReduit(): boolean {
  return useSyncExternalStore(abonner, lire, () => false)
}
