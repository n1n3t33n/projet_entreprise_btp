/*
  Calcul du diagramme de Venn des logements « à surveiller ».

  Trois ensembles réels, lus dans l'avancement par logement (RG-A6, RG-A8) :
  - en retard : au moins une étape dont la date prévue est dépassée ;
  - bloqués : au moins une étape bloquée ;
  - à contrôler : une part déclarée pas encore validée (déclaré > validé).

  Le diagramme montre surtout les recoupements : un logement à la fois bloqué
  et en retard est plus urgent qu'un logement qui n'a qu'un seul problème.
*/

import type { AvancementAgrege } from '@/features/pilotage/types'
import { ecartDeclareValide } from '@/features/pilotage/types'

/** Ensembles du diagramme, dans un ordre fixe (la couleur suit l'ensemble). */
/**
 * Écart minimal (en points de pourcentage) pour dire qu'un logement a du
 * déclaré non validé : les pourcentages sont pondérés, donc des flottants, et
 * un écart de l'ordre de 1e-12 ne doit pas compter.
 */
export const ECART_MINIMAL_POINTS = 0.05

/** Vrai si le terrain a déclaré plus que ce qui est validé sur ce logement. */
export function aDuDeclareNonValide(logement: AvancementAgrege): boolean {
  return ecartDeclareValide(logement) > ECART_MINIMAL_POINTS
}

export type EnsembleLogements = 'enRetard' | 'bloques' | 'aControler'

export const ENSEMBLES_LOGEMENTS: readonly EnsembleLogements[] = [
  'enRetard',
  'bloques',
  'aControler',
]

/**
 * Région du diagramme : combinaison exacte d'ensembles (ex. « bloqués et en
 * retard, mais rien à contrôler »). Chaque logement appartient à une seule
 * région, ou à aucune s'il n'a aucun problème.
 */
export type RegionVenn = {
  ensembles: EnsembleLogements[]
  logements: string[]
}

export type DonneesVenn = {
  /** Nombre de logements dans chaque ensemble (régions confondues). */
  tailles: Record<EnsembleLogements, number>
  /** Les sept régions possibles, y compris les vides. */
  regions: RegionVenn[]
  /** Logements sans aucun des trois problèmes. */
  sansProbleme: number
}

function appartenances(logement: AvancementAgrege): EnsembleLogements[] {
  return ENSEMBLES_LOGEMENTS.filter((ensemble) => {
    if (ensemble === 'enRetard') return logement.nombreEnRetard > 0
    if (ensemble === 'bloques') return logement.nombreBloquees > 0
    return aDuDeclareNonValide(logement)
  })
}

/** Toutes les combinaisons non vides des trois ensembles, de la plus simple à la triple. */
function combinaisons(): EnsembleLogements[][] {
  const resultat: EnsembleLogements[][] = []
  for (let masque = 1; masque < 1 << ENSEMBLES_LOGEMENTS.length; masque += 1) {
    resultat.push(ENSEMBLES_LOGEMENTS.filter((_, rang) => (masque & (1 << rang)) !== 0))
  }
  return resultat.sort((a, b) => a.length - b.length)
}

/** Range chaque logement dans sa région du diagramme. */
export function calculerVenn(logements: readonly AvancementAgrege[]): DonneesVenn {
  const regions: RegionVenn[] = combinaisons().map((ensembles) => ({ ensembles, logements: [] }))
  const tailles: Record<EnsembleLogements, number> = { enRetard: 0, bloques: 0, aControler: 0 }
  let sansProbleme = 0

  for (const logement of logements) {
    const siens = appartenances(logement)
    if (siens.length === 0) {
      sansProbleme += 1
      continue
    }
    siens.forEach((ensemble) => {
      tailles[ensemble] += 1
    })
    const region = regions.find(
      (candidate) =>
        candidate.ensembles.length === siens.length &&
        candidate.ensembles.every((ensemble) => siens.includes(ensemble)),
    )
    region?.logements.push(logement.libelleCible)
  }

  return { tailles, regions, sansProbleme }
}
