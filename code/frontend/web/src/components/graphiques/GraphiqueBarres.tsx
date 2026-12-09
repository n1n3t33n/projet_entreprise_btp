/*
  Barres horizontales groupées : comparer plusieurs éléments (des zones, par
  exemple) sur une même mesure. Horizontales pour que les libellés longs
  restent lisibles sans rotation.
*/

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Infobulle } from '@/components/graphiques/Infobulle'
import { COULEURS_GRAPHE, type Serie } from '@/components/graphiques/types'
import { useMouvementReduit } from '@/lib/hooks/useMouvementReduit'

type GraphiqueBarresProps = {
  donnees: readonly object[]
  cleLibelle: string
  series: Serie[]
  /** Borne haute de l'axe des valeurs ; automatique si absente. */
  maximum?: number
  formatValeur?: (valeur: number) => string
  /** Hauteur réservée à chaque élément, pour que les barres restent fines. */
  hauteurParLigne?: number
}

export function GraphiqueBarres({
  donnees,
  cleLibelle,
  series,
  maximum,
  formatValeur,
  hauteurParLigne = 44,
}: GraphiqueBarresProps) {
  const reduit = useMouvementReduit()
  const hauteur = Math.max(160, donnees.length * hauteurParLigne + 40)

  return (
    <div style={{ height: hauteur }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={donnees}
          layout="vertical"
          margin={{ top: 0, right: 12, bottom: 0, left: 0 }}
          barGap={2}
          barCategoryGap="28%"
        >
          <CartesianGrid stroke={COULEURS_GRAPHE.grille} strokeDasharray="3 4" horizontal={false} />
          <XAxis
            type="number"
            domain={maximum === undefined ? undefined : [0, maximum]}
            tickFormatter={formatValeur}
            tick={{ fill: COULEURS_GRAPHE.texteSecondaire, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey={cleLibelle}
            width={96}
            tick={{ fill: COULEURS_GRAPHE.texte, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: COULEURS_GRAPHE.grille, opacity: 0.5 }}
            content={<Infobulle formatValeur={formatValeur} />}
          />
          {series.map((serie) => (
            <Bar
              key={serie.cle}
              name={serie.libelle}
              dataKey={serie.cle}
              fill={serie.couleur}
              radius={[0, 4, 4, 0]}
              maxBarSize={14}
              isAnimationActive={!reduit}
              animationDuration={600}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
