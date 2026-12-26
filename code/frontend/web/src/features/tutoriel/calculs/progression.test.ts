import { describe, expect, it } from 'vitest'
import {
  basculerMission,
  compterMissions,
  ecrireProgression,
  lireProgression,
  progressionDeDepart,
  PROGRESSION_INITIALE,
} from '@/features/tutoriel/calculs/progression'
import type { Mission } from '@/features/tutoriel/types/domaine'

const mission = (id: string): Mission => ({
  id,
  titre: id,
  aide: id,
  lieu: { ecran: 'stock' },
})

describe('progression du tutoriel', () => {
  it('relit ce qu’elle a écrit', () => {
    const progression = { visiteVue: true, missions: ['a', 'b'] }
    expect(lireProgression(ecrireProgression(progression))).toEqual(progression)
  })

  it.each([null, '', 'pas du json', '42', 'null', '[]'])(
    'repart de zéro sur un contenu inattendu (%s)',
    (brut) => {
      expect(lireProgression(brut)).toEqual(PROGRESSION_INITIALE)
    },
  )

  it('repropose la visite après un changement de version, sans perdre les missions', () => {
    const ancien = JSON.stringify({ version: 0, visiteVue: true, missions: ['a', 3] })
    expect(lireProgression(ancien)).toEqual({ visiteVue: false, missions: ['a'] })
  })

  it('coche puis décoche sans modifier l’original', () => {
    const cochee = basculerMission(PROGRESSION_INITIALE, 'a')
    expect(cochee.missions).toEqual(['a'])
    expect(basculerMission(cochee, 'a').missions).toEqual([])
    expect(PROGRESSION_INITIALE.missions).toEqual([])
  })

  it('ne compte que les missions proposées', () => {
    const progression = { visiteVue: true, missions: ['a', 'ancienne'] }
    expect(compterMissions(progression, [mission('a'), mission('b')])).toEqual({
      faites: 1,
      total: 2,
    })
  })
})

describe('progression au début d’une session', () => {
  const dejaVue = { visiteVue: true, missions: ['a'] }

  it('garde la visite fermée si elle a déjà été vue (usage normal)', () => {
    expect(progressionDeDepart(dejaVue, false)).toEqual(dejaVue)
  })

  it('rouvre la visite à chaque connexion en démonstration, sans perdre les missions', () => {
    expect(progressionDeDepart(dejaVue, true)).toEqual({ visiteVue: false, missions: ['a'] })
  })
})
