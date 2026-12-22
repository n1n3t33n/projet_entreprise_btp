/*
  Capacités du module équipes pour le compte connecté. Les écrans appellent
  ce crochet et ne lisent jamais les permissions brutes.
*/

import { usePeut } from '@/features/auth/hooks/usePeut'
import { capacitesEquipes, type CapacitesEquipes } from '@/features/equipes/config/capacites'

export function useCapacitesEquipes(): CapacitesEquipes {
  return capacitesEquipes(usePeut())
}
