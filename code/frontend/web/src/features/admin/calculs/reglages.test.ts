import { describe, expect, it } from 'vitest'
import { verifierSaisie } from '@/features/admin/calculs/reglages'
import type { ReglageApplication } from '@/features/admin/types/reglages'

const SESSION: ReglageApplication = {
  cle: 'session_web_h',
  famille: 'sessions',
  type: 'entier',
  valeur: '8',
  valeurDefaut: '8',
  personnalise: false,
  minimum: 1,
  maximum: 24,
  unite: 'h',
  libelle: "Durée d'une session web",
  sansEffet: false,
}

describe('contrôle d’une saisie de réglage', () => {
  it('accepte les bornes elles-mêmes', () => {
    expect(verifierSaisie(SESSION, '1')).toBeNull()
    expect(verifierSaisie(SESSION, '24')).toBeNull()
  })

  it('refuse une valeur hors bornes', () => {
    expect(verifierSaisie(SESSION, '0')).toBe('minimum')
    expect(verifierSaisie(SESSION, '25')).toBe('maximum')
  })

  it('refuse un texte, un vide ou une décimale pour un entier', () => {
    expect(verifierSaisie(SESSION, 'huit')).toBe('nombre')
    expect(verifierSaisie(SESSION, ' ')).toBe('nombre')
    expect(verifierSaisie(SESSION, '1.5')).toBe('nombre')
  })

  it('ne contrôle pas les bornes d’un oui/non', () => {
    const escalade: ReglageApplication = {
      ...SESSION,
      type: 'booleen',
      minimum: null,
      maximum: null,
    }
    expect(verifierSaisie(escalade, 'true')).toBeNull()
  })
})
