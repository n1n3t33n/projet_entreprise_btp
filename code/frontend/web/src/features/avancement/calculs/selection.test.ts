import { describe, expect, it } from 'vitest'
import {
  lienAvancement,
  lireEtatLogements,
  logementCorrespond,
} from '@/features/avancement/calculs/selection'

describe('sélection de l’écran Avancement', () => {
  it('produit une adresse sans paramètre pour la vue par défaut', () => {
    expect(lienAvancement()).toBe('/avancement')
    expect(lienAvancement({ vue: 'suivi', logements: 'tous' })).toBe('/avancement')
  })

  it('place la sous-section dans le chemin et l’état dans les paramètres', () => {
    expect(lienAvancement({ vue: 'a-valider' })).toBe('/avancement/a-valider')
    const lien = lienAvancement({ logements: 'bloques' })
    expect(lien).toBe('/avancement?logements=bloques')
    expect(lireEtatLogements(new URLSearchParams(lien.split('?')[1]))).toBe('bloques')
  })

  it('ignore une valeur inconnue au lieu d’échouer', () => {
    expect(lireEtatLogements(new URLSearchParams('logements=pirate'))).toBe('tous')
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
