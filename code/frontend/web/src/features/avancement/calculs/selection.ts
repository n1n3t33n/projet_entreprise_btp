/*
  Sélection de l'écran Avancement portée par l'adresse (URL).

  Un indicateur cliquable (tableau de bord, en-tête de l'écran) mène à une
  vue déjà filtrée : l'onglet ouvert et l'état des logements retenus sont
  écrits dans l'adresse. L'adresse se partage, se met en favori et survit au
  rechargement ; « Précédent » revient à la vue d'avant.

  Paramètres :
  - `vue=a-valider`             → onglet de la file de validation ;
  - `logements=bloques`         → logements ayant au moins une étape bloquée ;
  - `logements=en-retard`       → logements ayant au moins une étape en retard.
  Toute valeur inconnue est ignorée (vue par défaut), jamais une erreur.
*/

import type { LigneLogement } from '@/features/avancement/types'

export type VueAvancement = 'suivi' | 'a-valider'
export type EtatLogements = 'tous' | 'bloques' | 'en-retard'

export type SelectionAvancement = {
  vue: VueAvancement
  logements: EtatLogements
}

export const CHEMIN_AVANCEMENT = '/avancement'

const PARAM_VUE = 'vue'
const PARAM_LOGEMENTS = 'logements'

const VUES: readonly VueAvancement[] = ['suivi', 'a-valider']
const ETATS: readonly EtatLogements[] = ['tous', 'bloques', 'en-retard']

function parmi<T extends string>(valeur: string | null, permis: readonly T[], defaut: T): T {
  return permis.find((possible) => possible === valeur) ?? defaut
}

/** Lit la sélection dans les paramètres de l'adresse. */
export function lireSelectionAvancement(parametres: URLSearchParams): SelectionAvancement {
  return {
    vue: parmi(parametres.get(PARAM_VUE), VUES, 'suivi'),
    logements: parmi(parametres.get(PARAM_LOGEMENTS), ETATS, 'tous'),
  }
}

/** Paramètres d'adresse d'une sélection ; les valeurs par défaut n'y figurent pas. */
export function parametresAvancement(selection: Partial<SelectionAvancement>): URLSearchParams {
  const parametres = new URLSearchParams()
  if (selection.vue && selection.vue !== 'suivi') {
    parametres.set(PARAM_VUE, selection.vue)
  }
  if (selection.logements && selection.logements !== 'tous') {
    parametres.set(PARAM_LOGEMENTS, selection.logements)
  }
  return parametres
}

/** Adresse complète de l'écran Avancement pour une sélection. */
export function lienAvancement(selection: Partial<SelectionAvancement> = {}): string {
  const requete = parametresAvancement(selection).toString()
  return requete ? `${CHEMIN_AVANCEMENT}?${requete}` : CHEMIN_AVANCEMENT
}

/** Vrai si un logement fait partie de l'état demandé. */
export function logementCorrespond(
  ligne: Pick<LigneLogement, 'nombreBloquees' | 'nombreEnRetard'>,
  etat: EtatLogements,
): boolean {
  if (etat === 'bloques') {
    return ligne.nombreBloquees > 0
  }
  if (etat === 'en-retard') {
    return ligne.nombreEnRetard > 0
  }
  return true
}
