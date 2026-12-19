/*
  Types de mouvement proposés à la saisie.

  `GET /types-mouvement` sert tout le référentiel, y compris les types que le
  serveur réserve à ses propres opérations : stock initial (import),
  ajustements d'inventaire, contre-mouvements d'annulation. Il refuse qu'on
  les saisisse (`TYPES_RESERVES`, domaines/stock/services/mouvements.py) : les
  formulaires ne les proposent donc pas.
*/

import type { SensMouvement, TypeMouvement } from '@/features/stock/types'

export const TYPES_RESERVES: ReadonlySet<string> = new Set([
  'ENT_STOCK_INITIAL',
  'AJU_INVENTAIRE_PLUS',
  'AJU_INVENTAIRE_MOINS',
  'ANN_PLUS',
  'ANN_MOINS',
])

/** Types d'un sens que l'utilisateur peut saisir, dans l'ordre reçu. */
export function typesSaisissables(
  types: readonly TypeMouvement[],
  sens: SensMouvement,
): TypeMouvement[] {
  return types.filter((type) => type.sens === sens && !TYPES_RESERVES.has(type.code))
}
