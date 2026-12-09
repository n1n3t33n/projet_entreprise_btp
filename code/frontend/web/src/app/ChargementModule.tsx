/*
  Attente affichée pendant l'arrivée d'un module chargé à la demande
  (voir `routes/index.tsx`). Elle suit la règle commune des attentes : rien
  avant 2 s, un indicateur ensuite, une phrase au-delà de 5 s.
*/

import { IndicateurAttente } from '@/components/ui'

export function ChargementModule() {
  return <IndicateurAttente actif />
}
