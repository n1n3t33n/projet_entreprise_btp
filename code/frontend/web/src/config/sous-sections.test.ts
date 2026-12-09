import { describe, expect, it } from 'vitest'
import {
  cheminSousSection,
  decouperChemin,
  sousSectionActive,
  sousSectionsDe,
} from '@/config/sous-sections'

describe('sous-sections des écrans', () => {
  it('ouvre la première sous-section quand l’adresse n’en précise pas', () => {
    expect(sousSectionActive('referentiels', undefined)?.id).toBe('catalogue')
  })

  it('ouvre la sous-section demandée, ou la première si elle est inconnue', () => {
    expect(sousSectionActive('referentiels', 'magasins')?.id).toBe('magasins')
    expect(sousSectionActive('referentiels', 'inconnue')?.id).toBe('catalogue')
  })

  it('n’invente rien pour un écran sans sous-section', () => {
    expect(sousSectionsDe('journal')).toEqual([])
    expect(sousSectionActive('journal', 'x')).toBeNull()
  })

  it('garde l’adresse courte pour la première sous-section', () => {
    expect(cheminSousSection('stock', 'articles')).toBe('/stock')
    expect(cheminSousSection('stock', 'arborescence')).toBe('/stock/arborescence')
  })

  it('découpe un chemin en écran et sous-section', () => {
    expect(decouperChemin('/stock/arborescence')).toEqual({
      base: '/stock',
      segment: 'arborescence',
    })
    expect(decouperChemin('/stock')).toEqual({ base: '/stock', segment: undefined })
  })
})
