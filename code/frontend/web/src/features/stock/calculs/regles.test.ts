import { describe, expect, it } from 'vitest'
import { grouperAlertes } from '@/features/stock/calculs/alertes'
import { estAnnulable, etatDecision, motifManquant } from '@/features/stock/calculs/decisions'
import { typesSaisissables } from '@/features/stock/calculs/types-mouvement'
import type { AlerteSeuil, MouvementStock, TypeMouvement } from '@/features/stock/types'

function mouvement(remplace: Partial<MouvementStock> = {}): MouvementStock {
  return {
    uuid: 'M-1',
    idArticle: 'A-1',
    idMagasin: 'MAG',
    idLogement: null,
    codeTypeMouvement: 'SOR_LOGEMENT',
    sens: 'sortie',
    quantiteSaisie: 120,
    quantiteBase: 120,
    dateOperation: '2026-12-19T08:00:00Z',
    horodatageServeur: '2026-12-19T08:00:00Z',
    statutValidation: 'a_valider',
    referenceExterne: null,
    idAuteur: 'MAGASINIER',
    nomAuteur: 'Magasinier',
    motif: null,
    uuidMouvementAnnule: null,
    deriveHorloge: false,
    ...remplace,
  }
}

describe('décision sur une sortie', () => {
  it('un autre compte peut décider d’une sortie en attente, même délai dépassé', () => {
    expect(etatDecision(mouvement(), 'RT')).toBe('possible')
    expect(etatDecision(mouvement({ statutValidation: 'en_alerte' }), 'RT')).toBe('possible')
  })

  it('l’auteur ne décide pas de sa propre saisie (RG-D11)', () => {
    expect(etatDecision(mouvement(), 'MAGASINIER')).toBe('auteur')
  })

  it('une sortie déjà décidée ou annulée n’attend plus rien', () => {
    for (const statut of ['valide', 'rejete', 'annule'] as const) {
      expect(etatDecision(mouvement({ statutValidation: statut }), 'RT')).toBe('deja_decidee')
    }
  })

  it('exige un motif non vide seulement quand il est requis', () => {
    expect(motifManquant('   ', true)).toBe(true)
    expect(motifManquant('Quantité erronée', true)).toBe(false)
    expect(motifManquant('', false)).toBe(false)
  })
})

describe('annulation par contre-mouvement', () => {
  it('un mouvement s’annule une fois ; un contre-mouvement ne s’annule pas', () => {
    expect(estAnnulable(mouvement({ statutValidation: 'valide' }))).toBe(true)
    expect(estAnnulable(mouvement({ statutValidation: 'annule' }))).toBe(false)
    expect(estAnnulable(mouvement({ uuidMouvementAnnule: 'M-0' }))).toBe(false)
  })
})

describe('types proposés à la saisie', () => {
  const type = (code: string, sens: 'entree' | 'sortie'): TypeMouvement => ({
    code,
    libelle: code,
    sens,
    motifObligatoire: false,
    destinationObligatoire: false,
  })
  const types = [
    type('ENT_RECEPTION', 'entree'),
    type('ENT_STOCK_INITIAL', 'entree'),
    type('ANN_PLUS', 'entree'),
    type('AJU_INVENTAIRE_PLUS', 'entree'),
    type('SOR_LOGEMENT', 'sortie'),
    type('ANN_MOINS', 'sortie'),
  ]

  it('écarte les types réservés au serveur, dans chaque sens', () => {
    expect(typesSaisissables(types, 'entree').map(({ code }) => code)).toEqual(['ENT_RECEPTION'])
    expect(typesSaisissables(types, 'sortie').map(({ code }) => code)).toEqual(['SOR_LOGEMENT'])
  })
})

describe('bandeau des alertes', () => {
  let compteur = 0
  const alerte = (
    type: AlerteSeuil['type'],
    statut: AlerteSeuil['statut'] = 'ouverte',
  ): AlerteSeuil => {
    compteur += 1
    return {
      idAlerte: `ALR-${compteur}`,
      type,
      niveau: 'critique',
      message: '',
      dateEmission: '2026-12-19T08:00:00Z',
      statut,
      idArticle: 'A',
      idMagasin: 'MAG',
      designation: 'Ciment',
    }
  }

  it('compte les alertes ouvertes par nature, la plus grave d’abord', () => {
    const groupes = grouperAlertes(
      [
        alerte('seuil_minimal'),
        alerte('seuil_critique'),
        alerte('seuil_critique'),
        alerte('stock_negatif'),
        alerte('seuil_critique', 'traitee'),
      ],
      true,
    )
    expect(groupes.map(({ type, nombre }) => [type, nombre])).toEqual([
      ['stock_negatif', 1],
      ['seuil_critique', 2],
      ['seuil_minimal', 1],
    ])
  })

  it('mène chaque pastille à la liste filtrée correspondante', () => {
    const [negatif, critique] = grouperAlertes(
      [alerte('stock_negatif'), alerte('seuil_critique')],
      true,
    )
    expect(negatif?.lien).toBe('/stock?niveau=negatifs')
    expect(critique?.lien).toBe('/stock?niveau=sous-critique')
  })

  it('ne propose la file des sorties à valider qu’au compte qui peut valider', () => {
    expect(grouperAlertes([alerte('validation_en_retard')], true)[0]?.lien).toBe('/stock/a-valider')
    expect(grouperAlertes([alerte('validation_en_retard')], false)[0]?.lien).toBeNull()
  })
})
