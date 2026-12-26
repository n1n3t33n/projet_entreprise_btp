import { useCallback, useState } from 'react'
import {
  basculerMission,
  ecrireProgression,
  lireProgression,
  progressionDeDepart,
} from '@/features/tutoriel/calculs/progression'
import { DEMO_HEBERGEE } from '@/config/demo'
import type { Progression } from '@/features/tutoriel/types/domaine'

/*
  Progression d'un compte, gardée dans ce navigateur.

  La modélisation ne prévoit pas de la conserver côté serveur : sur un autre
  poste, la visite est donc proposée de nouveau. Une clé par compte évite que
  deux personnes partageant un poste se gênent. En démonstration, la visite
  se rouvre à chaque connexion (voir config/demo).
*/

const PREFIXE_CLE = 'chantiersync.tutoriel.'

function lire(cle: string): Progression {
  try {
    return lireProgression(window.localStorage.getItem(cle))
  } catch {
    return lireProgression(null)
  }
}

function ecrire(cle: string, progression: Progression): void {
  try {
    window.localStorage.setItem(cle, ecrireProgression(progression))
  } catch {
    // Stockage indisponible (navigation privée) : la visite sera reproposée.
  }
}

export type ProgressionCompte = {
  progression: Progression
  marquerVisiteVue: () => void
  basculer: (idMission: string) => void
}

export function useProgression(idUtilisateur: string): ProgressionCompte {
  const cle = `${PREFIXE_CLE}${idUtilisateur}`
  const [progression, setProgression] = useState<Progression>(() =>
    progressionDeDepart(lire(cle), DEMO_HEBERGEE),
  )

  const enregistrer = useCallback(
    (suivante: Progression) => {
      setProgression(suivante)
      ecrire(cle, suivante)
    },
    [cle],
  )

  const marquerVisiteVue = useCallback(
    () => enregistrer({ ...progression, visiteVue: true }),
    [enregistrer, progression],
  )

  const basculer = useCallback(
    (idMission: string) => enregistrer(basculerMission(progression, idMission)),
    [enregistrer, progression],
  )

  return { progression, marquerVisiteVue, basculer }
}
