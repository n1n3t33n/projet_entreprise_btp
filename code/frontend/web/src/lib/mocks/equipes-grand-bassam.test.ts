import { afterEach, describe, expect, it } from 'vitest'
import {
  ajouterMembre,
  modifierMembre,
  reinitialiserEquipes,
} from '@/lib/mocks/equipes-grand-bassam'
import { definirReglageMock } from '@/lib/mocks/reglages-grand-bassam'

// Équipe EQ-001 de la démonstration : Koffi N'Guessan (USR-003) en est le chef.
describe('simulation : chefs d’équipe (réglage « Plusieurs chefs par équipe »)', () => {
  afterEach(() => {
    definirReglageMock('plusieurs_chefs_equipe', null)
    reinitialiserEquipes()
  })

  it('permet plusieurs chefs par défaut', () => {
    const resultat = modifierMembre('EQ-001', 'USR-T01', true, null)
    expect('motif' in resultat).toBe(false)
  })

  it('refuse un second chef, à la nomination comme à l’ajout, quand un seul est permis', () => {
    definirReglageMock('plusieurs_chefs_equipe', 'false')
    const nomination = modifierMembre('EQ-001', 'USR-T01', true, null)
    expect(nomination).toMatchObject({ statut: 409, motif: 'CHEF_DEJA_NOMME' })
    expect(ajouterMembre('EQ-001', 'USR-T04', true)).toMatchObject({ motif: 'CHEF_DEJA_NOMME' })

    // Le chef en poste cède son rôle : la nomination passe.
    expect('motif' in modifierMembre('EQ-001', 'USR-003', false, null)).toBe(false)
    expect('motif' in modifierMembre('EQ-001', 'USR-T01', true, null)).toBe(false)
  })
})
