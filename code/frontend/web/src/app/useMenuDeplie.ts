import { useCallback, useState } from 'react'
import {
  basculer,
  CLE_MENU_DEPLIE,
  type ChoixDepliage,
  ecrireChoix,
  estDeplie,
  lireChoix,
} from '@/config/menu-deplie'
import type { IdEcran } from '@/config/navigation'

/** Lecture prudente : le stockage peut être indisponible (navigation privée). */
function choixEnregistres(): ChoixDepliage {
  try {
    return lireChoix(window.localStorage.getItem(CLE_MENU_DEPLIE))
  } catch {
    return {}
  }
}

function enregistrer(choix: ChoixDepliage): void {
  try {
    window.localStorage.setItem(CLE_MENU_DEPLIE, ecrireChoix(choix))
  } catch {
    // Choix non conservé : le menu reste utilisable.
  }
}

export type MenuDeplie = {
  /** L'écran montre-t-il ses sous-sections ? */
  deplie: (ecran: IdEcran, ecranOuvert: boolean) => boolean
  /** Déplie ou replie les sous-sections de l'écran. */
  basculerEcran: (ecran: IdEcran, ecranOuvert: boolean) => void
}

/** Sous-sections dépliées du menu, conservées d'une visite à l'autre. */
export function useMenuDeplie(): MenuDeplie {
  const [choix, setChoix] = useState<ChoixDepliage>(choixEnregistres)

  const deplie = useCallback(
    (ecran: IdEcran, ecranOuvert: boolean) => estDeplie(choix, ecran, ecranOuvert),
    [choix],
  )

  const basculerEcran = useCallback((ecran: IdEcran, ecranOuvert: boolean) => {
    setChoix((precedents) => {
      const suivants = basculer(precedents, ecran, ecranOuvert)
      enregistrer(suivants)
      return suivants
    })
  }, [])

  return { deplie, basculerEcran }
}
