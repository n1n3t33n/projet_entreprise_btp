/*
  Capacités du module gammes pour le compte connecté. Les écrans appellent ce
  crochet et ne lisent jamais les permissions brutes.
*/

import { usePeut } from '@/features/auth/hooks/usePeut'
import { capacitesGammes, type CapacitesGammes } from '@/features/gammes/config/capacites'

export function useCapacitesGammes(): CapacitesGammes {
  return capacitesGammes(usePeut())
}
