/*
  Conversions au bord de l'application, alignées sur le contrat du serveur
  (F-11) : statut du logement en cycle de vie (I-34), surface de référence
  facultative, chantier d'un paramètre (I-35).
*/

import { describe, expect, it } from 'vitest'
import { corpsParametre } from '@/features/parametrage/api/mapping'
import {
  mapperTypeLogement,
  statutLogementDepuisDb,
  statutLogementVersDb,
} from '@/features/referentiels/api/mapping'

describe('statut du logement', () => {
  it('lit et écrit le cycle de vie du serveur', () => {
    for (const [db, app] of [
      ['A_VENIR', 'a_venir'],
      ['EN_COURS', 'en_cours'],
      ['LIVRE', 'livre'],
    ] as const) {
      expect(statutLogementDepuisDb(db)).toBe(app)
      expect(statutLogementVersDb(app)).toBe(db)
    }
  })

  it('ramène une valeur inconnue au début du cycle', () => {
    expect(statutLogementDepuisDb('ACTIF')).toBe('a_venir')
  })
})

describe('type de logement', () => {
  it('garde une surface non renseignée à null au lieu de 0', () => {
    const type = mapperTypeLogement({
      code_type: 'T3',
      libelle: 'T3',
      surface_reference: null,
      actif: true,
    })
    expect(type.surfaceReference).toBeNull()
  })

  it('convertit une surface transportée en chaîne', () => {
    const type = mapperTypeLogement({
      code_type: 'T4',
      libelle: 'T4',
      surface_reference: '92.500',
      actif: true,
    })
    expect(type.surfaceReference).toBe(92.5)
  })
})

describe('corps d’un paramètre', () => {
  const saisie = { cle: 'seuil', valeur: '3', typeValeur: 'entier' as const, libelle: null }

  it('envoie le chantier quand il est connu', () => {
    expect(corpsParametre({ ...saisie, idChantier: 'c-1' }).chantier_id_chantier).toBe('c-1')
  })

  it('laisse le serveur choisir le chantier unique sinon', () => {
    expect(corpsParametre({ ...saisie, idChantier: null })).not.toHaveProperty(
      'chantier_id_chantier',
    )
  })
})
