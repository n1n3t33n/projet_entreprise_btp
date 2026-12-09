/*
  Calculs du tableau de bord : séries pour les courbes, barres et radars.

  Fonctions pures. La courbe des validations est reconstruite à partir du
  journal d'exécution (RG-A5) : chaque passage à « validée » est un événement
  horodaté et non modifiable, ce qui en fait une source fiable dans le temps.
  Une étape validée ne revient jamais en arrière (un rejet part d'une étape
  déclarée, pas d'une étape validée), donc le cumul ne fait que monter.
*/

import type { AvancementAgrege, EvenementJournal } from '@/features/pilotage/types'

/** Point d'une courbe cumulée, un par jour où il s'est passé quelque chose. */
export type PointCumul = {
  /** Jour, au format `AAAA-MM-JJ`. */
  jour: string
  declarees: number
  validees: number
}

/** Jour local (`AAAA-MM-JJ`) d'un horodatage ISO. */
function jourDe(horodatage: string): string {
  const date = new Date(horodatage)
  const mois = String(date.getMonth() + 1).padStart(2, '0')
  const jour = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${mois}-${jour}`
}

/**
 * Cumul, jour par jour, des déclarations de fin et des validations d'étapes.
 *
 * Les deux séries comptent des étapes : elles partagent donc le même axe
 * (aucun double axe). Les jours sans événement ne sont pas inventés.
 */
export function cumulParJour(evenements: readonly EvenementJournal[]): PointCumul[] {
  const parJour = new Map<string, { declarees: number; validees: number }>()

  for (const evenement of evenements) {
    const estDeclaration = evenement.statutApres === 'terminee_declaree'
    const estValidation = evenement.statutApres === 'validee'
    if (!estDeclaration && !estValidation) {
      continue
    }
    const jour = jourDe(evenement.horodatageServeur)
    const compte = parJour.get(jour) ?? { declarees: 0, validees: 0 }
    parJour.set(jour, {
      declarees: compte.declarees + (estDeclaration ? 1 : 0),
      validees: compte.validees + (estValidation ? 1 : 0),
    })
  }

  let declarees = 0
  let validees = 0
  return [...parJour.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([jour, compte]) => {
      declarees += compte.declarees
      validees += compte.validees
      return { jour, declarees, validees }
    })
}

/** Ligne d'un radar ou d'un graphique en barres : un axe, deux mesures en %. */
export type MesureAvancement = {
  id: string
  libelle: string
  valide: number
  declare: number
}

/**
 * Mesures validé / déclaré d'une liste d'agrégats, arrondies à l'unité.
 * L'ordre du serveur est conservé (ordre des corps d'état, ordre des zones).
 */
export function mesuresAvancement(agregats: readonly AvancementAgrege[]): MesureAvancement[] {
  return agregats.map((agregat) => ({
    id: agregat.idCible,
    libelle: agregat.libelleCible,
    valide: Math.round(agregat.pourcentageValide),
    declare: Math.round(agregat.pourcentageDeclare),
  }))
}
