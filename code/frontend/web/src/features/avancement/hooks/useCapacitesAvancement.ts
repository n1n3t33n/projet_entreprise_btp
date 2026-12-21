/*
  Capacités du module avancement pour le compte connecté. Les écrans appellent
  ce crochet et ne lisent jamais les permissions brutes.
*/

import { usePeut } from '@/features/auth/hooks/usePeut'
import {
  capacitesAvancement,
  type CapacitesAvancement,
} from '@/features/avancement/config/capacites'

export function useCapacitesAvancement(): CapacitesAvancement {
  return capacitesAvancement(usePeut())
}
