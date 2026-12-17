import { X } from '@phosphor-icons/react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui'
import { useFocusPiege } from '@/components/ui/useOverlay'
import { placerBulle, type Position } from '@/features/tutoriel/calculs/placement'
import { useZoneEclairee } from '@/features/tutoriel/hooks/useZoneEclairee'
import type { EtapeVisite } from '@/features/tutoriel/types/domaine'
import { tr } from '@/i18n/tr'
import { cn } from '@/lib/cn'

/** Respiration autour de la zone éclairée. */
const MARGE_ECLAIRAGE = 6

type BulleVisiteProps = {
  etape: EtapeVisite
  /** Rang de l'étape, à partir de 0. */
  indice: number
  total: number
  onPrecedent: () => void
  onSuivant: () => void
  /** Quitter la visite : croix, « Passer la visite » ou touche Échap. */
  onPasser: () => void
}

/**
 * Une étape de la visite : la page est assombrie sauf la zone expliquée.
 *
 * Le voile bloque les clics : pendant la visite on regarde, on n'agit pas. Le
 * panneau reste monté d'une étape à l'autre, donc le focus clavier reste sur
 * « Suivant » et la visite se parcourt à la touche Entrée.
 */
export function BulleVisite({
  etape,
  indice,
  total,
  onPrecedent,
  onSuivant,
  onPasser,
}: BulleVisiteProps) {
  const reference = useRef<HTMLDivElement>(null)
  const identifiant = useId()
  const { rectangle, prete } = useZoneEclairee(etape.repere)
  const [position, setPosition] = useState<Position>({ x: 0, y: 0 })
  useFocusPiege(reference, true, onPasser)

  useLayoutEffect(() => {
    const placer = () => {
      const bulle = reference.current
      if (!bulle) return
      setPosition(
        placerBulle(
          rectangle,
          { largeur: bulle.offsetWidth, hauteur: bulle.offsetHeight },
          { largeur: window.innerWidth, hauteur: window.innerHeight },
        ),
      )
    }
    placer()
    window.addEventListener('resize', placer)
    return () => window.removeEventListener('resize', placer)
  }, [rectangle, etape])

  const premiere = indice === 0
  const derniere = indice === total - 1

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-hidden">
      {rectangle ? (
        <div
          aria-hidden
          data-eclairage={etape.repere}
          className="absolute rounded-carte ring-2 ring-ciel"
          style={{
            left: rectangle.x - MARGE_ECLAIRAGE,
            top: rectangle.y - MARGE_ECLAIRAGE,
            width: rectangle.largeur + 2 * MARGE_ECLAIRAGE,
            height: rectangle.hauteur + 2 * MARGE_ECLAIRAGE,
            // Une seule ombre, très étendue, assombrit tout le reste de la page.
            boxShadow: '0 0 0 2px var(--color-ciel), 0 0 0 200vmax rgb(0 31 66 / 0.62)',
          }}
        />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-[rgb(0_31_66/0.62)]" />
      )}

      <div
        ref={reference}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${identifiant}-titre`}
        aria-describedby={`${identifiant}-texte`}
        tabIndex={-1}
        className={cn(
          'absolute left-0 top-0 w-[22rem] max-w-[calc(100vw-2rem)] rounded-carte border border-bordure bg-surface p-5 shadow-levee focus:outline-none',
          !prete && 'opacity-0',
        )}
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      >
        {/* La clé rejoue l'apparition du texte seul, sans démonter les boutons. */}
        <div aria-live="polite">
          <div key={etape.id} className="animate-apparition pr-8">
            <p className="text-xs font-semibold text-sarcelle">
              {tr('Étape {n} sur {total}', { n: indice + 1, total })}
            </p>
            <h2 id={`${identifiant}-titre`} className="mt-1 text-lg font-bold text-marine">
              {etape.titre}
            </h2>
            <p id={`${identifiant}-texte`} className="mt-2 text-sm leading-relaxed text-texte">
              {etape.texte}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-row-reverse items-center justify-between gap-2">
          <Button variante="primaire" taille="sm" onClick={onSuivant}>
            {premiere ? tr('Commencer') : derniere ? tr('Voir mes missions') : tr('Suivant')}
          </Button>
          <Button variante="discret" taille="sm" onClick={premiere ? onPasser : onPrecedent}>
            {premiere ? tr('Passer la visite') : tr('Précédent')}
          </Button>
        </div>

        {!premiere && (
          <Button
            variante="discret"
            taille="sm"
            icone={X}
            aria-label={tr('Quitter la visite')}
            onClick={onPasser}
            className="absolute right-3 top-3"
          />
        )}
      </div>
    </div>,
    document.body,
  )
}
