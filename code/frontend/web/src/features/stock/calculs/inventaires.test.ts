import { describe, expect, it } from 'vitest'
import { ecartPourcent, lignesAExaminer } from '@/features/stock/calculs/inventaires'
import type { Inventaire, LigneInventaire } from '@/features/stock/types'

function ligne(champs: Partial<LigneInventaire>): LigneInventaire {
  return {
    idLigne: 'L1',
    idArticle: 'A1',
    codeArticle: 'A0001',
    designation: 'Ciment',
    codeUnite: 'SAC',
    quantiteTheorique: 200,
    quantiteComptee: 196,
    ecart: -4,
    statut: 'comptee',
    uuidAjustement: null,
    ...champs,
  }
}

describe('écarts d’inventaire', () => {
  it('seules les lignes comptées attendent une décision', () => {
    const inventaire = {
      lignes: [
        ligne({ idLigne: 'L1' }),
        ligne({ idLigne: 'L2', statut: 'validee' }),
        ligne({ idLigne: 'L3', statut: 'a_compter', quantiteComptee: null, ecart: null }),
      ],
    } as Inventaire
    expect(lignesAExaminer(inventaire).map((l) => l.idLigne)).toEqual(['L1'])
  })

  it('l’écart se lit en pourcentage du théorique', () => {
    expect(ecartPourcent(ligne({}))).toBe(-2)
    expect(ecartPourcent(ligne({ ecart: 30 }))).toBe(15)
  })

  it('pas de pourcentage sans comptage ni théorique', () => {
    expect(ecartPourcent(ligne({ ecart: null, quantiteComptee: null }))).toBeNull()
    expect(ecartPourcent(ligne({ quantiteTheorique: 0, ecart: 5 }))).toBeNull()
  })
})
