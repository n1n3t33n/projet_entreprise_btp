/*
  Sélection de niveau du stock, portée par l'adresse (URL).

  Les indicateurs de stock (tableau de bord, en-tête de l'écran Stock) mènent
  à la liste déjà filtrée. Outre les quatre niveaux de seuil, trois
  regroupements correspondent exactement à ce que comptent ces indicateurs :
  - `a-surveiller`  : tout article qui n'est pas au niveau « plein » ;
  - `sous-critique` : niveaux « critique » et « vide » (même périmètre que
    l'indicateur serveur « sous le seuil critique », qui inclut vides et
    négatifs) ;
  - `negatifs`      : quantité négative, anomalie à corriger.

  Paramètre : `niveau=<valeur>`. Valeur inconnue → tous les articles.
*/

import type { NiveauSeuil } from '@/lib/seuils'

export type RegroupementStock = 'a-surveiller' | 'sous-critique' | 'negatifs'
export type SelectionStock = 'tous' | NiveauSeuil | RegroupementStock

export const CHEMIN_STOCK = '/stock'
const PARAM_NIVEAU = 'niveau'

export const NIVEAUX_SEUIL: readonly NiveauSeuil[] = ['vide', 'critique', 'mini', 'plein']
export const REGROUPEMENTS_STOCK: readonly RegroupementStock[] = [
  'a-surveiller',
  'sous-critique',
  'negatifs',
]
const SELECTIONS: readonly SelectionStock[] = ['tous', ...NIVEAUX_SEUIL, ...REGROUPEMENTS_STOCK]

/** Lit la sélection dans les paramètres de l'adresse. */
export function lireSelectionStock(parametres: URLSearchParams): SelectionStock {
  const valeur = parametres.get(PARAM_NIVEAU)
  return SELECTIONS.find((possible) => possible === valeur) ?? 'tous'
}

/** Paramètres d'adresse d'une sélection ; « tous » n'y figure pas. */
export function parametresStock(selection: SelectionStock): URLSearchParams {
  const parametres = new URLSearchParams()
  if (selection !== 'tous') {
    parametres.set(PARAM_NIVEAU, selection)
  }
  return parametres
}

/** Adresse complète de l'écran Stock pour une sélection. */
export function lienStock(selection: SelectionStock = 'tous'): string {
  const requete = parametresStock(selection).toString()
  return requete ? `${CHEMIN_STOCK}?${requete}` : CHEMIN_STOCK
}

/** Vrai si une ligne de stock fait partie de la sélection. */
export function articleCorrespond(
  ligne: { niveau: NiveauSeuil; quantite: number },
  selection: SelectionStock,
): boolean {
  switch (selection) {
    case 'tous':
      return true
    case 'a-surveiller':
      return ligne.niveau !== 'plein'
    case 'sous-critique':
      return ligne.niveau === 'critique' || ligne.niveau === 'vide'
    case 'negatifs':
      return ligne.quantite < 0
    default:
      return ligne.niveau === selection
  }
}
