/*
  Regroupement des alertes ouvertes du stock (EF-STK-07) pour le bandeau de
  l'écran Stock : une pastille par nature d'alerte, de la plus grave à la
  moins grave, chacune menant à la liste déjà filtrée (indicateurs
  cliquables). Fonction pure, testée.
*/

import { cheminSousSection } from '@/config/sous-sections'
import { lienStock } from '@/features/stock/calculs/selection'
import type { AlerteSeuil, TypeAlerteSeuil } from '@/features/stock/types'

export type GroupeAlertes = {
  type: TypeAlerteSeuil
  nombre: number
  /** Liste filtrée correspondante, ou `null` si l'écran visé est fermé au compte. */
  lien: string | null
}

/** Gravité décroissante : une quantité négative est une anomalie à corriger d'abord. */
const ORDRE: readonly TypeAlerteSeuil[] = [
  'stock_negatif',
  'seuil_critique',
  'validation_en_retard',
  'seuil_minimal',
]

function lienDe(type: TypeAlerteSeuil, peutValider: boolean): string | null {
  switch (type) {
    case 'stock_negatif':
      return lienStock('negatifs')
    case 'seuil_critique':
      return lienStock('sous-critique')
    case 'seuil_minimal':
      return lienStock('mini')
    case 'validation_en_retard':
      return peutValider ? cheminSousSection('stock', 'a-valider') : null
  }
}

/** Alertes ouvertes comptées par nature ; les natures sans alerte sont omises. */
export function grouperAlertes(
  alertes: readonly AlerteSeuil[],
  peutValider: boolean,
): GroupeAlertes[] {
  const ouvertes = alertes.filter((alerte) => alerte.statut === 'ouverte')
  return ORDRE.map((type) => ({
    type,
    nombre: ouvertes.filter((alerte) => alerte.type === type).length,
    lien: lienDe(type, peutValider),
  })).filter((groupe) => groupe.nombre > 0)
}
