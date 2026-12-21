/*
  Calculs des écarts d'inventaire (EF-STK-08), sans effet de bord.

  Une ligne « comptée » attend une décision ; l'écart en pourcentage dit au
  valideur si l'ajustement demandera une seconde validation (RG-S9, règle
  ECART_INVENTAIRE, réglée côté serveur).
*/

import type { Inventaire, LigneInventaire } from '@/features/stock/types'

/** Lignes comptées qui attendent la décision d'un valideur. */
export function lignesAExaminer(inventaire: Inventaire): LigneInventaire[] {
  return inventaire.lignes.filter((ligne) => ligne.statut === 'comptee')
}

/**
 * Écart en pourcentage de la quantité théorique, arrondi au dixième ;
 * `null` si la ligne n'est pas comptée ou si le théorique est nul.
 */
export function ecartPourcent(ligne: LigneInventaire): number | null {
  if (ligne.ecart === null || ligne.quantiteTheorique === 0) {
    return null
  }
  return Math.round((ligne.ecart / ligne.quantiteTheorique) * 1000) / 10
}
