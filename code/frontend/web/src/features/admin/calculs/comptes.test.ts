import { describe, expect, it } from 'vitest'
import { peutChangerStatut } from '@/features/admin/calculs/comptes'

describe('statut modifiable dans le formulaire de compte', () => {
  it('reste libre pour une création', () => {
    expect(peutChangerStatut(null, 'moi')).toBe(true)
  })

  it('reste libre pour le compte d’un tiers', () => {
    expect(peutChangerStatut({ id: 'autre' }, 'moi')).toBe(true)
  })

  it('est verrouillé sur son propre compte', () => {
    expect(peutChangerStatut({ id: 'moi' }, 'moi')).toBe(false)
  })

  it('ne verrouille rien sans session connue', () => {
    expect(peutChangerStatut({ id: 'moi' }, null)).toBe(true)
  })
})
