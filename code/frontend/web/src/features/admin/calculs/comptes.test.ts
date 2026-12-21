import { describe, expect, it } from 'vitest'
import { acquereursProposes, peutChangerStatut } from '@/features/admin/calculs/comptes'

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

describe('acquéreurs proposés au rattachement (RG-D10)', () => {
  const libre = { id: 'A1', nom: 'Diallo', prenom: 'Mariam', numeroLogement: 'A01', idCompte: null }
  const pris = { ...libre, id: 'A2', numeroLogement: 'B02', idCompte: 'USR-009' }

  it('propose les acquéreurs libres à un nouveau compte', () => {
    expect(acquereursProposes([libre, pris], null)).toEqual([libre])
  })

  it('garde l’acquéreur déjà rattaché au compte modifié', () => {
    expect(acquereursProposes([libre, pris], 'USR-009')).toEqual([libre, pris])
  })
})
