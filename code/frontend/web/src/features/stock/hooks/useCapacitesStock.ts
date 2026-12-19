/*
  Capacités du module stock pour le compte connecté. Les écrans appellent ce
  crochet et ne lisent jamais les permissions brutes.
*/

import { usePeut } from '@/features/auth/hooks/usePeut'
import { capacitesStock, type CapacitesStock } from '@/features/stock/config/capacites'

export function useCapacitesStock(): CapacitesStock {
  return capacitesStock(usePeut())
}
