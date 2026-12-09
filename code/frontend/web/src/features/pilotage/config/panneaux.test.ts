/*
  Tests du choix des panneaux par rôle : chaque rôle n'a que ses vues utiles,
  et jamais une vue dont il n'a pas la capacité.
*/

import { describe, expect, it } from 'vitest'
import { capacitesPilotagePourRole } from './capacites'
import { panneauxPilotagePourRole } from './panneaux'

const panneaux = (role: Parameters<typeof capacitesPilotagePourRole>[0]) => [
  ...panneauxPilotagePourRole(role, capacitesPilotagePourRole(role)),
]

describe('panneauxPilotagePourRole', () => {
  it('donne à la direction une vue de pilotage, sans détail opérationnel', () => {
    expect(panneaux('direction')).toEqual(['parcours', 'progression', 'zones', 'stock'])
  })

  it('donne au responsable technique les vues de contrôle et de déblocage', () => {
    expect(panneaux('responsable_technique')).toEqual([
      'parcours',
      'logementsASuivre',
      'corpsEtat',
      'venn',
    ])
  })

  it("ne donne aucun panneau aux rôles qui n'ont pas le tableau de bord", () => {
    expect(panneaux('commercial')).toEqual([])
    expect(panneaux('administrateur')).toEqual([])
    expect(panneaux('acquereur')).toEqual([])
  })

  it('retire un panneau dont la capacité manque', () => {
    const sansStock = { ...capacitesPilotagePourRole('direction'), peutVoirStock: false }
    expect([...panneauxPilotagePourRole('direction', sansStock)]).not.toContain('stock')
  })
})
