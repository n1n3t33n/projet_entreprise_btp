/*
  Choix des logements à mettre en avant sur le tableau de bord.

  Règle (RG-A8 : un blocage immobilise une équipe et passe en premier) :
  1. le plus d'étapes bloquées ;
  2. puis le plus d'étapes en retard ;
  3. puis le plus grand écart déclaré − validé (travail en attente de contrôle).
  Un logement sans aucun de ces problèmes n'est jamais mis en avant.
*/

import type { AvancementAgrege } from '@/features/pilotage/types'
import { ecartDeclareValide } from '@/features/pilotage/types'
import { aDuDeclareNonValide } from '@/features/pilotage/calculs/venn'

/** Nombre de logements suivis par défaut : assez pour agir, assez peu pour lire. */
export const NOMBRE_LOGEMENTS_A_SUIVRE = 4

function aUnProbleme(logement: AvancementAgrege): boolean {
  return logement.nombreBloquees > 0 || logement.nombreEnRetard > 0 || aDuDeclareNonValide(logement)
}

/** Logements à suivre, du plus urgent au moins urgent. */
export function logementsASuivre(
  logements: readonly AvancementAgrege[],
  nombre: number = NOMBRE_LOGEMENTS_A_SUIVRE,
): AvancementAgrege[] {
  return logements
    .filter(aUnProbleme)
    .sort(
      (a, b) =>
        b.nombreBloquees - a.nombreBloquees ||
        b.nombreEnRetard - a.nombreEnRetard ||
        ecartDeclareValide(b) - ecartDeclareValide(a),
    )
    .slice(0, Math.max(0, nombre))
}

/**
 * Rang de l'étape « en cours de route » d'un logement : la première, dans
 * l'ordre de la gamme, qui n'est pas validée. `-1` si tout est validé.
 */
export function rangEtapeCourante(statuts: readonly string[]): number {
  return statuts.findIndex((statut) => statut !== 'validee')
}
