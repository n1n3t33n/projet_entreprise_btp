/*
  Compteur de notifications non lues, relu à l'intervalle réglé par
  l'administrateur (réglage « Actualisation des notifications »). La relecture
  s'arrête quand l'onglet est masqué et reprend à son retour : rien ne tourne
  pour rien. Une erreur réseau masque la pastille au lieu d'afficher un
  chiffre périmé ; la relecture suivante la rétablit.
*/

import { useCallback, useEffect, useState } from 'react'
import { useReglages } from '@/app/reglages-context'
import { compterNonLues, EVENEMENT_LECTURE_NOTIFICATIONS } from '@/features/notifications/api'

export type CompteurNotifications = {
  /** Nombre de non lues, `null` tant qu'il est inconnu (chargement, erreur). */
  nonLues: number | null
  /** Relit le compteur tout de suite (après une lecture, par exemple). */
  actualiser: () => void
}

export function useCompteurNotifications(actif: boolean): CompteurNotifications {
  const { intervalleNotificationsMs } = useReglages()
  const [nonLues, setNonLues] = useState<number | null>(null)

  const actualiser = useCallback(() => {
    if (!actif || document.hidden) {
      return
    }
    compterNonLues().then(setNonLues, () => setNonLues(null))
  }, [actif])

  useEffect(() => {
    if (!actif) {
      setNonLues(null)
      return
    }
    actualiser()
    const minuterie = window.setInterval(actualiser, intervalleNotificationsMs)
    document.addEventListener('visibilitychange', actualiser)
    window.addEventListener(EVENEMENT_LECTURE_NOTIFICATIONS, actualiser)
    return () => {
      window.clearInterval(minuterie)
      document.removeEventListener('visibilitychange', actualiser)
      window.removeEventListener(EVENEMENT_LECTURE_NOTIFICATIONS, actualiser)
    }
  }, [actif, actualiser, intervalleNotificationsMs])

  return { nonLues, actualiser }
}
