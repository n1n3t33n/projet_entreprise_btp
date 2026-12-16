/*
  Contrôle d'une saisie de réglage avant l'envoi.

  Le serveur refait ce contrôle et fait foi ; ici, on évite seulement un
  aller-retour pour une faute visible.
*/

import type { ReglageApplication } from '@/features/admin/types/reglages'

export type ErreurSaisie = 'nombre' | 'minimum' | 'maximum'

export function verifierSaisie(reglage: ReglageApplication, saisie: string): ErreurSaisie | null {
  if (reglage.type !== 'entier' && reglage.type !== 'decimal') {
    return null
  }
  const nombre = saisie.trim() === '' ? Number.NaN : Number(saisie)
  if (!Number.isFinite(nombre) || (reglage.type === 'entier' && !Number.isInteger(nombre))) {
    return 'nombre'
  }
  if (reglage.minimum !== null && nombre < reglage.minimum) {
    return 'minimum'
  }
  if (reglage.maximum !== null && nombre > reglage.maximum) {
    return 'maximum'
  }
  return null
}
