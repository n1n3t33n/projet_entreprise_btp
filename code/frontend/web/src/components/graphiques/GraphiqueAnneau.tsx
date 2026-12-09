/*
  Anneau « part d'un tout » (au plus six parts, sinon un autre graphique).

  Le total est écrit au centre : c'est le chiffre qu'on lit en premier. Les
  parts sont séparées par un liseré de la couleur du fond, et chaque part se
  survole pour lire sa valeur exacte.
*/

import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Infobulle } from '@/components/graphiques/Infobulle'
import { COULEURS_GRAPHE, type PartAnneau } from '@/components/graphiques/types'
import { useMouvementReduit } from '@/lib/hooks/useMouvementReduit'

type GraphiqueAnneauProps = {
  parts: PartAnneau[]
  /** Valeur écrite au centre (souvent le total ou le pourcentage principal). */
  valeurCentre: string
  libelleCentre: string
  hauteur?: number
  formatValeur?: (valeur: number) => string
}

export function GraphiqueAnneau({
  parts,
  valeurCentre,
  libelleCentre,
  hauteur = 220,
  formatValeur,
}: GraphiqueAnneauProps) {
  const reduit = useMouvementReduit()
  const donnees = parts.map((part) => ({
    name: part.libelle,
    value: part.nombre,
    fill: part.couleur,
    couleur: part.couleur,
  }))

  return (
    <div className="relative" style={{ height: hauteur }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={donnees}
            dataKey="value"
            nameKey="name"
            innerRadius="64%"
            outerRadius="92%"
            paddingAngle={1.5}
            cornerRadius={4}
            stroke={COULEURS_GRAPHE.surface}
            strokeWidth={2}
            startAngle={90}
            endAngle={-270}
            isAnimationActive={!reduit}
            animationDuration={600}
          />
          <Tooltip content={<Infobulle formatValeur={formatValeur} />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold leading-none text-marine tabular-nums">
          {valeurCentre}
        </span>
        <span className="mt-1 max-w-[7rem] text-xs text-texte-secondaire">{libelleCentre}</span>
      </div>
    </div>
  )
}
