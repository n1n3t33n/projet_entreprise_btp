import { describe, expect, it } from 'vitest'
import { decisionEtapeVersDb, mapperEvenement } from '@/features/avancement/api/mapping'
import type { EvenementExecutionDto } from '@/features/avancement/api/dto'

const EVENEMENT: EvenementExecutionDto = {
  uuid: 'EVX-1',
  etape_travaux_id_etape: 'ETP-1',
  statut_avant: 'EN_COURS',
  statut_apres: 'BLOQUEE',
  horodatage_appareil: '2026-12-21T08:00:00Z',
  horodatage_serveur: '2026-12-21T08:05:00Z',
  commentaire: null,
  utilisateur_id_utilisateur: 'USR-CCH',
  nom_auteur: 'Chef de chantier',
  est_delegation: true,
  pour_le_compte_de_id_utilisateur: 'USR-TEC',
  nom_pour_le_compte_de: 'Technicien',
  motif_blocage_code_motif: 'MANQUE_MATERIEL',
  article_id_article: 'ART-1',
}

describe('conversions de l’avancement', () => {
  it('envoie la décision au format du serveur (I-30)', () => {
    expect(decisionEtapeVersDb('valider')).toBe('ACCEPTE')
    expect(decisionEtapeVersDb('rejeter')).toBe('REFUSE')
  })

  it('garde la délégation et l’article manquant d’un événement', () => {
    const evenement = mapperEvenement(EVENEMENT)
    expect(evenement.estDelegation).toBe(true)
    expect(evenement.nomPourLeCompteDe).toBe('Technicien')
    expect(evenement.idArticle).toBe('ART-1')
  })

  it('tolère un événement sans délégation ni article', () => {
    const evenement = mapperEvenement({
      ...EVENEMENT,
      est_delegation: false,
      nom_pour_le_compte_de: undefined,
      article_id_article: undefined,
    })
    expect(evenement.nomPourLeCompteDe).toBeNull()
    expect(evenement.idArticle).toBeNull()
  })
})
