/*
  Réglages de l'application, partagés par les écrans et les messages brefs.
*/

import { createContext, useContext } from 'react'
import type { Reglages } from '@/config/reglages'

export type ReglagesContexteValeur = Reglages & {
  /** Relit les réglages après une modification par l'administrateur. */
  rechargerReglages: () => void
}

export const ReglagesContexte = createContext<ReglagesContexteValeur | null>(null)

export function useReglages(): ReglagesContexteValeur {
  const contexte = useContext(ReglagesContexte)

  if (!contexte) {
    throw new Error("useReglages doit être utilisé à l'intérieur de ReglagesProvider.")
  }

  return contexte
}
