/*
  Diagramme de Venn à trois ensembles, dessiné en SVG (Recharts ne le propose
  pas). Chaque région porte son nombre d'éléments ; la survoler ou la
  sélectionner au clavier affiche la liste des éléments qu'elle contient.

  Le composant ne calcule rien : il reçoit les régions déjà formées (voir
  `features/pilotage/calculs/venn`).
*/

import { useState } from 'react'
import { COULEURS_GRAPHE } from '@/components/graphiques/types'
import { cn } from '@/lib/cn'
import { tr } from '@/i18n/tr'

export type EnsembleVenn = {
  cle: string
  libelle: string
  couleur: string
  taille: number
}

export type RegionDiagramme = {
  /** Clés des ensembles qui forment la région. */
  ensembles: string[]
  elements: string[]
}

type DiagrammeVennProps = {
  /** Exactement trois ensembles, dans un ordre fixe. */
  ensembles: [EnsembleVenn, EnsembleVenn, EnsembleVenn]
  regions: RegionDiagramme[]
}

const RAYON = 72
const CENTRES = [
  { x: 118, y: 88 },
  { x: 192, y: 88 },
  { x: 155, y: 150 },
] as const

/** Position du nombre de chaque région, repérée par les rangs des ensembles qui la forment. */
const POSITIONS: Record<string, { x: number; y: number }> = {
  '0': { x: 88, y: 74 },
  '1': { x: 222, y: 74 },
  '2': { x: 155, y: 190 },
  '0-1': { x: 155, y: 66 },
  '0-2': { x: 116, y: 134 },
  '1-2': { x: 194, y: 134 },
  '0-1-2': { x: 155, y: 110 },
}

function cleRegion(region: RegionDiagramme, ensembles: EnsembleVenn[]): string {
  return region.ensembles
    .map((cle) => ensembles.findIndex((ensemble) => ensemble.cle === cle))
    .sort((a, b) => a - b)
    .join('-')
}

function libelleRegion(region: RegionDiagramme, ensembles: EnsembleVenn[]): string {
  return region.ensembles
    .map((cle) => ensembles.find((ensemble) => ensemble.cle === cle)?.libelle ?? cle)
    .join(' + ')
}

export function DiagrammeVenn({ ensembles, regions }: DiagrammeVennProps) {
  const [survolee, setSurvolee] = useState<string | null>(null)
  const regionActive = regions.find((region) => cleRegion(region, ensembles) === survolee)

  return (
    <div className="flex flex-col gap-3">
      <svg
        viewBox="0 0 310 230"
        className="mx-auto h-auto w-full max-w-sm"
        role="group"
        aria-label={tr('Recoupements des logements à surveiller')}
      >
        {ensembles.map((ensemble, rang) => {
          const centre = CENTRES[rang]
          if (!centre) return null
          return (
            <circle
              key={ensemble.cle}
              cx={centre.x}
              cy={centre.y}
              r={RAYON}
              fill={ensemble.couleur}
              fillOpacity={0.16}
              stroke={ensemble.couleur}
              strokeWidth={2}
            />
          )
        })}
        {regions.map((region) => {
          const cle = cleRegion(region, ensembles)
          const position = POSITIONS[cle]
          if (!position) return null
          const vide = region.elements.length === 0
          return (
            <g
              key={cle}
              tabIndex={vide ? -1 : 0}
              role={vide ? undefined : 'button'}
              aria-label={`${libelleRegion(region, ensembles)} : ${region.elements.length}`}
              className={cn('outline-none', !vide && 'cursor-pointer')}
              onMouseEnter={() => setSurvolee(cle)}
              onMouseLeave={() => setSurvolee(null)}
              onFocus={() => setSurvolee(cle)}
              onBlur={() => setSurvolee(null)}
            >
              <circle
                cx={position.x}
                cy={position.y}
                r={14}
                fill={survolee === cle ? COULEURS_GRAPHE.surface : 'transparent'}
                stroke={survolee === cle ? COULEURS_GRAPHE.texte : 'none'}
                strokeWidth={1.5}
              />
              <text
                x={position.x}
                y={position.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={vide ? 12 : 15}
                fontWeight={vide ? 400 : 700}
                fill={vide ? COULEURS_GRAPHE.texteSecondaire : COULEURS_GRAPHE.texte}
              >
                {region.elements.length}
              </text>
            </g>
          )
        })}
      </svg>

      <p
        className="min-h-10 rounded-controle bg-fond-alt px-3 py-2 text-xs text-texte-secondaire"
        aria-live="polite"
      >
        {regionActive ? (
          <>
            <span className="font-semibold text-texte">
              {libelleRegion(regionActive, ensembles)}
            </span>
            {' — '}
            {regionActive.elements.length > 0
              ? regionActive.elements.join(', ')
              : tr('aucun logement')}
          </>
        ) : (
          tr('Survolez un nombre pour voir les logements concernés.')
        )}
      </p>
    </div>
  )
}
