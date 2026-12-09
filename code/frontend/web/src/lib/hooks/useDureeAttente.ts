/*
  Mesure le temps écoulé depuis le début d'une attente.

  Le crochet ne fait que compter ; la décision de ce qu'il faut afficher est
  prise par `palierPourDuree` (`lib/chargement/paliers`). L'horloge n'avance
  que pendant l'attente et repart de zéro à chaque nouvelle attente.

  Le pas de 250 ms suffit : les seuils sont à 2 s et 5 s, une précision plus
  fine provoquerait des rendus inutiles.
*/

import { useEffect, useState } from 'react'

const PAS_HORLOGE_MS = 250

/**
 * Durée écoulée, en millisecondes, depuis que `actif` est passé à vrai.
 * Vaut 0 tant que `actif` est faux.
 */
export function useDureeAttente(actif: boolean): number {
  const [duree, setDuree] = useState(0)

  useEffect(() => {
    if (!actif) {
      return
    }
    const debut = Date.now()
    const minuterie = window.setInterval(() => {
      setDuree(Date.now() - debut)
    }, PAS_HORLOGE_MS)
    return () => {
      window.clearInterval(minuterie)
      setDuree(0)
    }
  }, [actif])

  return actif ? duree : 0
}
