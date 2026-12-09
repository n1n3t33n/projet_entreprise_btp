import { describe, expect, it } from 'vitest'
import {
  lienAvancement,
  lireSelectionAvancement,
  logementCorrespond,
} from '@/features/avancement/calculs/selection'

describe('sélection de l’écran Avancement', () => {
  it('produit une adresse sans paramètre pour la vue par défaut', () => {
    expect(lienAvancement()).toBe('/avancement')
    expect(lienAvancement({ vue: 'suivi', logements: 'tous' })).toBe('/avancement')
  })

  it('écrit puis relit la même sélection (aller-retour)', () => {
    const lien = lienAvancement({ vue: 'a-valider', logements: 'bloques' })
    const parametres = new URLSearchParams(lien.split('?')[1])
    expect(lireSelectionAvancement(parametres)).toEqual({ vue: 'a-valider', logements: 'bloques' })
  })

  it('ignore une valeur inconnue au lieu d’échouer', () => {
    const parametres = new URLSearchParams('vue=inconnue&logements=pirate')
    expect(lireSelectionAvancement(parametres)).toEqual({ vue: 'suivi', logements: 'tous' })
  })

  it('retient les logements selon leurs blocages et retards', () => {
    const bloque = { nombreBloquees: 1, nombreEnRetard: 0 }
    const enRetard = { nombreBloquees: 0, nombreEnRetard: 2 }
    expect(logementCorrespond(bloque, 'bloques')).toBe(true)
    expect(logementCorrespond(enRetard, 'bloques')).toBe(false)
    expect(logementCorrespond(enRetard, 'en-retard')).toBe(true)
    expect(logementCorrespond(bloque, 'tous')).toBe(true)
  })
})
