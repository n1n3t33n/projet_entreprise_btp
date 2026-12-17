/*
  Accès au tutoriel depuis la coquille : le bouton d'aide de la barre
  supérieure n'a besoin que d'ouvrir le panneau, sans connaître son contenu.
*/

import { createContext, useContext } from 'react'

export type TutorielContexteValeur = {
  ouvrirAide: () => void
}

export const TutorielContexte = createContext<TutorielContexteValeur | null>(null)

export function useTutoriel(): TutorielContexteValeur {
  const contexte = useContext(TutorielContexte)

  if (!contexte) {
    throw new Error("useTutoriel doit être utilisé à l'intérieur de TutorielProvider.")
  }

  return contexte
}
