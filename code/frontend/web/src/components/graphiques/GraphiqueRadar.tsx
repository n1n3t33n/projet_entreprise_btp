/*
  Radar (diagramme de Kiviat) : plusieurs axes de même unité, ici des
  pourcentages de 0 à 100. Il montre d'un coup d'œil quels axes sont en avance
  et lesquels traînent, et l'écart entre deux séries (déclaré et validé).
*/

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { Infobulle } from '@/components/graphiques/Infobulle'
import { COULEURS_GRAPHE, type Serie } from '@/components/graphiques/types'
import { useMouvementReduit } from '@/lib/hooks/useMouvementReduit'

type GraphiqueRadarProps = {
  donnees: readonly object[]
  /** Clé du libellé de chaque axe. */
  cleAxe: string
  /** Séries dessinées, de l'arrière-plan au premier plan. */
  series: Serie[]
  hauteur?: number
}

const formatPourcentage = (valeur: number) => `${valeur} %`

export function GraphiqueRadar({ donnees, cleAxe, series, hauteur = 280 }: GraphiqueRadarProps) {
  const reduit = useMouvementReduit()

  return (
    <div style={{ height: hauteur }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={donnees} outerRadius="72%">
          <PolarGrid stroke={COULEURS_GRAPHE.grille} />
          <PolarAngleAxis
            dataKey={cleAxe}
            tick={{ fill: COULEURS_GRAPHE.texteSecondaire, fontSize: 11 }}
          />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          {series.map((serie, rang) => (
            <Radar
              key={serie.cle}
              name={serie.libelle}
              dataKey={serie.cle}
              stroke={serie.couleur}
              strokeWidth={2}
              fill={serie.couleur}
              fillOpacity={rang === series.length - 1 ? 0.28 : 0.12}
              dot={{ r: 3, fill: serie.couleur, strokeWidth: 0 }}
              isAnimationActive={!reduit}
              animationDuration={600}
            />
          ))}
          <Tooltip content={<Infobulle formatValeur={formatPourcentage} />} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}
