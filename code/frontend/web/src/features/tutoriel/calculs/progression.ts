/*
  Progression du tutoriel : lecture, écriture et calculs, sans accès au
  navigateur. Le texte lu vient du stockage local, donc de l'extérieur : tout ce
  qui n'a pas la forme attendue est ignoré et la visite est proposée à nouveau.
*/

import type { Mission, Progression } from '@/features/tutoriel/types/domaine'

/** À augmenter quand le contenu change assez pour reproposer la visite. */
export const VERSION_TUTORIEL = 1

export const PROGRESSION_INITIALE: Progression = { visiteVue: false, missions: [] }

export function lireProgression(brut: string | null): Progression {
  if (!brut) {
    return PROGRESSION_INITIALE
  }
  try {
    const valeur: unknown = JSON.parse(brut)
    if (!valeur || typeof valeur !== 'object') {
      return PROGRESSION_INITIALE
    }
    const { version, visiteVue, missions } = valeur as Record<string, unknown>
    return {
      visiteVue: version === VERSION_TUTORIEL && visiteVue === true,
      missions: Array.isArray(missions)
        ? missions.filter((mission): mission is string => typeof mission === 'string')
        : [],
    }
  } catch {
    return PROGRESSION_INITIALE
  }
}

/**
  Progression au début d'une session. En démonstration (`aChaqueConnexion`),
  la visite se rouvre à chaque connexion pour chaque nouveau visiteur ; les
  missions déjà cochées sont gardées.
*/
export function progressionDeDepart(lue: Progression, aChaqueConnexion: boolean): Progression {
  return aChaqueConnexion ? { ...lue, visiteVue: false } : lue
}

export function ecrireProgression(progression: Progression): string {
  return JSON.stringify({ version: VERSION_TUTORIEL, ...progression })
}

/** Coche une mission, ou la décoche si elle l'était déjà. */
export function basculerMission(progression: Progression, id: string): Progression {
  const { missions } = progression
  return {
    ...progression,
    missions: missions.includes(id) ? missions.filter((autre) => autre !== id) : [...missions, id],
  }
}

/** Missions accomplies parmi celles proposées au rôle (les autres ne comptent pas). */
export function compterMissions(
  progression: Progression,
  missions: readonly Mission[],
): { faites: number; total: number } {
  return {
    faites: missions.filter(({ id }) => progression.missions.includes(id)).length,
    total: missions.length,
  }
}
