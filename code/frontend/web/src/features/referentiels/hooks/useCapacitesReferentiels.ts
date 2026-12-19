/*
  Capacités du module référentiels pour le compte connecté. Les écrans
  appellent ce crochet et ne lisent jamais les permissions brutes.
*/

import { usePeut } from '@/features/auth/hooks/usePeut'
import {
  capacitesReferentiels,
  type CapacitesReferentiels,
} from '@/features/referentiels/config/capacites'

export function useCapacitesReferentiels(): CapacitesReferentiels {
  return capacitesReferentiels(usePeut())
}
