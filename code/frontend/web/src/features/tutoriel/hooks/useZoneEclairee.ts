import { useEffect, useState } from 'react'
import { partieVisible, type Rectangle } from '@/features/tutoriel/calculs/placement'

/** Temps laissé à un écran chargé à la demande pour faire apparaître la zone. */
const ATTENTE_MAX_MS = 1500

/** Hauteur de la barre supérieure : une zone cachée dessous n'est pas visible. */
const BORD_HAUT = 64

type Zone = {
  /** Partie visible de la zone, ou `null` s'il n'y a rien à éclairer. */
  rectangle: Rectangle | null
  /** Faux tant que l'on attend encore la zone : la bulle reste invisible. */
  prete: boolean
}

const EN_ATTENTE: Zone = { rectangle: null, prete: false }
const SANS_ZONE: Zone = { rectangle: null, prete: true }

/** Zone affichée portant ce repère. Le même repère peut exister deux fois (menu). */
function chercher(repere: string): { element: HTMLElement | null; masque: boolean } {
  const elements = [...document.querySelectorAll<HTMLElement>(`[data-visite="${repere}"]`)]
  const element = elements.find((candidat) => candidat.getClientRects().length > 0) ?? null
  return { element, masque: !element && elements.length > 0 }
}

/**
 * Suit à l'écran la zone désignée par un repère.
 *
 * La page finit de se charger pendant la visite et la zone se déplace : elle
 * est mesurée à chaque image, mais React n'est sollicité que si elle a bougé.
 */
export function useZoneEclairee(repere: string | undefined): Zone {
  const [zone, setZone] = useState<Zone>(EN_ATTENTE)

  useEffect(() => {
    if (!repere) {
      setZone(SANS_ZONE)
      return undefined
    }

    setZone(EN_ATTENTE)
    const debut = performance.now()
    let derniereMesure = ''
    let image = 0

    const publier = (suivante: Zone) => {
      const mesure = JSON.stringify(suivante)
      if (mesure !== derniereMesure) {
        derniereMesure = mesure
        setZone(suivante)
      }
    }

    const suivre = () => {
      const { element, masque } = chercher(repere)
      if (element) {
        const { x, y, width, height } = element.getBoundingClientRect()
        const horsChamp = y + height < BORD_HAUT + 40 || y > window.innerHeight - 80
        if (horsChamp) {
          element.scrollIntoView({ block: 'center', inline: 'nearest' })
        }
        publier({
          rectangle: partieVisible(
            { x, y, largeur: width, hauteur: height },
            { largeur: window.innerWidth, hauteur: window.innerHeight },
          ),
          prete: true,
        })
      } else if (masque || performance.now() - debut > ATTENTE_MAX_MS) {
        // Menu replié sur petit écran, ou zone absente : bulle au centre.
        publier(SANS_ZONE)
      }
      image = window.requestAnimationFrame(suivre)
    }

    image = window.requestAnimationFrame(suivre)
    return () => window.cancelAnimationFrame(image)
  }, [repere])

  return zone
}
