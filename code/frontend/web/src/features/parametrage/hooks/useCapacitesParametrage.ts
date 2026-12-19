/*
  Capacités du module paramétrage pour le compte connecté.
*/

import { usePeut } from '@/features/auth/hooks/usePeut'
import {
  capacitesParametrage,
  type CapacitesParametrage,
} from '@/features/parametrage/config/capacites'

export function useCapacitesParametrage(): CapacitesParametrage {
  return capacitesParametrage(usePeut())
}
