import { describe, expect, it } from 'vitest'
import {
  articleCorrespond,
  lienStock,
  lireSelectionStock,
} from '@/features/stock/calculs/selection'

describe('sélection de niveau du stock', () => {
  it('produit une adresse sans paramètre pour tous les articles', () => {
    expect(lienStock()).toBe('/stock')
    expect(lienStock('tous')).toBe('/stock')
  })

  it('écrit puis relit la même sélection (aller-retour)', () => {
    const parametres = new URLSearchParams(lienStock('sous-critique').split('?')[1])
    expect(lireSelectionStock(parametres)).toBe('sous-critique')
  })

  it('ignore une valeur inconnue', () => {
    expect(lireSelectionStock(new URLSearchParams('niveau=n-importe'))).toBe('tous')
  })

  it('applique les regroupements comptés par les indicateurs', () => {
    const plein = { niveau: 'plein' as const, quantite: 40 }
    const critique = { niveau: 'critique' as const, quantite: 2 }
    const negatif = { niveau: 'vide' as const, quantite: -3 }
    expect(articleCorrespond(plein, 'a-surveiller')).toBe(false)
    expect(articleCorrespond(critique, 'a-surveiller')).toBe(true)
    expect(articleCorrespond(critique, 'sous-critique')).toBe(true)
    expect(articleCorrespond(negatif, 'sous-critique')).toBe(true)
    expect(articleCorrespond(negatif, 'negatifs')).toBe(true)
    expect(articleCorrespond(critique, 'negatifs')).toBe(false)
    expect(articleCorrespond(critique, 'critique')).toBe(true)
  })
})
