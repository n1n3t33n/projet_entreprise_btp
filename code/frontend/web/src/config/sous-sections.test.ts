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

  it('retire une sous-section dont la permission manque', () => {
    const sansValidation = (code: string) => code !== 'api.mouvements.valider'
    const ids = (peut?: (code: string) => boolean) =>
      sousSectionsDe('stock', peut).map(({ id }) => id)

    expect(ids()).toContain('a-valider')
    expect(ids(() => true)).toContain('a-valider')
    expect(ids(sansValidation)).not.toContain('a-valider')
    // Une adresse vers une sous-section interdite retombe sur la vue par défaut.
    expect(sousSectionActive('stock', 'a-valider', sansValidation)?.id).toBe('articles')
  })

  it('la file de validation de l’avancement exige le droit de valider les étapes', () => {
    const ids = (permissions: string[]) =>
      sousSectionsDe('avancement', (code) => permissions.includes(code)).map(({ id }) => id)

    expect(ids(['api.avancement.lire', 'api.etapes.valider'])).toContain('a-valider')
    // Direction et commercial consultent sans valider : pas d'onglet « À valider ».
    expect(ids(['api.avancement.lire'])).toEqual(['suivi'])
  })

  it('les écarts d’inventaire exigent la lecture et la validation des inventaires', () => {
    const ids = (permissions: string[]) =>
      sousSectionsDe('stock', (code) => permissions.includes(code)).map(({ id }) => id)

    expect(ids(['api.inventaires.lire', 'api.inventaires.valider'])).toContain('ecarts')
    expect(ids(['api.inventaires.lire'])).not.toContain('ecarts')
  })
})
