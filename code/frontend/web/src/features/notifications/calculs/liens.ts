/*
  Écran à ouvrir pour une notification, selon son type (catalogue des types,
  migration notifications 0002). Sans écran adapté, la notification se lit
  seulement.
*/

import { lienAvancement } from '@/features/avancement/calculs/selection'
import type { Notification } from '@/features/notifications/types'

const LIENS_PAR_TYPE: Record<string, () => string> = {
  ETAPE_A_CONTROLER: () => lienAvancement({ vue: 'a-valider' }),
  ETAPE_BLOQUEE: () => lienAvancement({ logements: 'bloques' }),
  ETAPE_EN_RETARD: () => lienAvancement({ logements: 'en-retard' }),
  SORTIE_A_VALIDER: () => '/stock/a-valider',
  VALIDATION_EN_RETARD: () => '/stock/a-valider',
  SEUIL_MINIMAL: () => '/stock',
  SEUIL_CRITIQUE: () => '/stock',
  STOCK_NEGATIF: () => '/stock',
  MANQUE_MATERIEL: () => '/stock',
  ANOMALIE_SYNCHRONISATION: () => '/synchronisation',
  RAPPORT_HEBDOMADAIRE: () => '/tableau-de-bord',
  ETAPE_FRANCHIE: () => '/espace-acquereur',
}

/** Chemin de l'écran en cause, ou `null` si aucun écran ne s'y rapporte. */
export function lienNotification(notification: Notification): string | null {
  return LIENS_PAR_TYPE[notification.codeType]?.() ?? null
}
