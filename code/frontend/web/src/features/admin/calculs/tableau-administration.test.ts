import { describe, expect, it } from 'vitest'
import {
  syntheseAppareils,
  syntheseComptes,
  syntheseConnexions,
  voitTableauAdministration,
} from '@/features/admin/calculs/tableau-administration'

const REFERENCE = new Date('2026-12-21T12:00:00Z')

function ilYaHeures(heures: number): string {
  return new Date(REFERENCE.getTime() - heures * 3_600_000).toISOString()
}

describe('synthèse des comptes', () => {
  it('compte actifs et inactifs, et range les rôles du plus au moins nombreux', () => {
    const synthese = syntheseComptes([
      { statut: 'actif', role: 'technicien' },
      { statut: 'actif', role: 'technicien' },
      { statut: 'inactif', role: 'magasinier' },
      { statut: 'actif', role: 'direction' },
    ])
    expect(synthese).toEqual({
      total: 4,
      actifs: 3,
      inactifs: 1,
      parRole: [
        { role: 'technicien', nombre: 2 },
        { role: 'magasinier', nombre: 1 },
        { role: 'direction', nombre: 1 },
      ],
    })
  })

  it('regroupe les membres d’équipe sans rôle sous une seule entrée', () => {
    const synthese = syntheseComptes([
      { statut: 'actif', role: null },
      { statut: 'actif', role: 'direction' },
      { statut: 'actif', role: null },
    ])
    expect(synthese.parRole).toEqual([
      { role: null, nombre: 2 },
      { role: 'direction', nombre: 1 },
    ])
  })
})

describe('synthèse des appareils (RG-Y7)', () => {
  const appareil = (
    id: string,
    statut: 'actif' | 'revoque' | 'inactif',
    synchro: string | null,
  ) => ({
    id,
    statut,
    derniereSynchronisation: synchro,
  })

  it('isole les appareils actifs à relancer, le plus ancien d’abord', () => {
    const synthese = syntheseAppareils(
      [
        appareil('A', 'actif', ilYaHeures(2)),
        appareil('B', 'actif', ilYaHeures(30)),
        appareil('C', 'actif', null),
        appareil('D', 'revoque', ilYaHeures(200)),
        appareil('E', 'actif', ilYaHeures(80)),
      ],
      REFERENCE,
    )
    expect(synthese.actifs).toBe(4)
    expect(synthese.revoques).toBe(1)
    expect(synthese.aRelancer.map((a) => a.id)).toEqual(['C', 'E', 'B'])
  })
})

describe('synthèse des connexions', () => {
  it('compte connexions et échecs des 7 derniers jours seulement', () => {
    const synthese = syntheseConnexions(
      [
        { action: 'connexion', horodatage: ilYaHeures(1) },
        { action: 'connexion', horodatage: ilYaHeures(24 * 8) },
        { action: 'echec_connexion', horodatage: ilYaHeures(5) },
        { action: 'echec_connexion', horodatage: ilYaHeures(30) },
        { action: 'creation_compte', horodatage: ilYaHeures(1) },
      ],
      REFERENCE,
    )
    expect(synthese).toEqual({ connexions: 1, echecs: 2 })
  })
})

describe('choix du tableau d’administration', () => {
  it('s’affiche dès qu’une permission d’accès est détenue, jamais sans', () => {
    expect(voitTableauAdministration((code) => code === 'api.audit.lire')).toBe(true)
    expect(voitTableauAdministration((code) => code === 'api.stock.lire')).toBe(false)
  })
})
