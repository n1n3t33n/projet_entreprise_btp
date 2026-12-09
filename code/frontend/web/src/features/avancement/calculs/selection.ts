/*
  Sélection de l'écran Avancement portée par l'adresse (URL).

  Un indicateur cliquable (tableau de bord, en-tête de l'écran) mène à une
  vue déjà filtrée : la sous-section ouverte (chemin) et l'état des logements
  retenus (paramètre) sont écrits dans l'adresse. L'adresse se partage, se met en favori et survit au
  rechargement ; « Précédent » revient à la vue d'avant.

  Adresse :
  - `/avancement/a-valider`     → sous-section de la file de validation
    (voir config/sous-sections) ;
  - `logements=bloques`         → logements ayant au moins une étape bloquée ;
  - `logements=en-retard`       → logements ayant au moins une étape en retard.
  Toute valeur inconnue est ignorée (vue par défaut), jamais une erreur.
*/

import type { LigneLogement } from '@/features/avancement/types'
import { cheminSousSection } from '@/config/sous-sections'

export type VueAvancement = 'suivi' | 'a-valider'
export type EtatLogements = 'tous' | 'bloques' | 'en-retard'

export type SelectionAvancement = {
  vue: VueAvancement
  logements: EtatLogements
}

const PARAM_LOGEMENTS = 'logements'

const ETATS: readonly EtatLogements[] = ['tous', 'bloques', 'en-retard']

function parmi<T extends string>(valeur: string | null, permis: readonly T[], defaut: T): T {
  return permis.find((possible) => possible === valeur) ?? defaut
}

/** Lit l'état des logements dans les paramètres de l'adresse. */
export function lireEtatLogements(parametres: URLSearchParams): EtatLogements {
  return parmi(parametres.get(PARAM_LOGEMENTS), ETATS, 'tous')
}

/** Paramètres d'adresse d'un état de logements ; « tous » n'y figure pas. */
export function parametresLogements(logements: EtatLogements): URLSearchParams {
  const parametres = new URLSearchParams()
  if (logements !== 'tous') {
    parametres.set(PARAM_LOGEMENTS, logements)
  }
  return parametres
}

/** Adresse complète de l'écran Avancement pour une sélection. */
export function lienAvancement(selection: Partial<SelectionAvancement> = {}): string {
  const chemin = cheminSousSection('avancement', selection.vue ?? 'suivi')
  const requete = parametresLogements(selection.logements ?? 'tous').toString()
  return requete ? `${chemin}?${requete}` : chemin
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
