/*
  Courbe dans le temps : une ou plusieurs séries de même unité, sur un seul
  axe (jamais deux échelles superposées). Une ligne verticale suit le pointeur
  et l'infobulle donne les valeurs exactes du jour survolé.
*/

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Infobulle } from '@/components/graphiques/Infobulle'
import { COULEURS_GRAPHE, type Serie } from '@/components/graphiques/types'
import { useMouvementReduit } from '@/lib/hooks/useMouvementReduit'

type GraphiqueCourbeProps = {
  donnees: readonly object[]
  cleAbscisse: string
  series: Serie[]
  /** Met en forme les graduations et l'intitulé de l'infobulle (une date, par exemple). */
  formatAbscisse?: (valeur: string) => string
  formatValeur?: (valeur: number) => string
  hauteur?: number
}

export function GraphiqueCourbe({
  donnees,
  cleAbscisse,
  series,
  formatAbscisse = (valeur) => valeur,
  formatValeur,
  hauteur = 260,
}: GraphiqueCourbeProps) {
  const reduit = useMouvementReduit()

  return (
    <div style={{ height: hauteur }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={donnees} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <defs>
            {series.map((serie) => (
              <linearGradient
                key={serie.cle}
                id={`degrade-${serie.cle}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={serie.couleur} stopOpacity={0.24} />
                <stop offset="100%" stopColor={serie.couleur} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke={COULEURS_GRAPHE.grille} strokeDasharray="3 4" vertical={false} />
          <XAxis
            dataKey={cleAbscisse}
            tickFormatter={formatAbscisse}
            tick={{ fill: COULEURS_GRAPHE.texteSecondaire, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: COULEURS_GRAPHE.texteSecondaire, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ stroke: COULEURS_GRAPHE.texteSecondaire, strokeDasharray: '3 3' }}
            content={<Infobulle formatValeur={formatValeur} formatLibelle={formatAbscisse} />}
          />
          {series.map((serie) => (
            <Area
              key={serie.cle}
              type="monotone"
              name={serie.libelle}
              dataKey={serie.cle}
              stroke={serie.couleur}
              strokeWidth={2}
              fill={`url(#degrade-${serie.cle})`}
              activeDot={{ r: 5, strokeWidth: 2, stroke: COULEURS_GRAPHE.surface }}
              isAnimationActive={!reduit}
              animationDuration={700}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
