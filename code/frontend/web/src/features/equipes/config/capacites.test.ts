import { describe, expect, it } from 'vitest'
import { capacitesEquipes } from '@/features/equipes/config/capacites'
import { verificateurPermissions } from '@/features/auth/calculs/droits-session'
import { PERMISSIONS_API_PAR_ROLE } from '@/lib/mocks/permissions-api-grand-bassam'

function pour(role: string) {
  return capacitesEquipes(verificateurPermissions([...(PERMISSIONS_API_PAR_ROLE[role] ?? [])]))
}

describe('capacités Équipes (EF-REF-06, arbitrage du 2026-12-22)', () => {
  it('l’administrateur compose sans affecter', () => {
    expect(pour('ADMINISTRATEUR')).toEqual({
      peutConsulter: true,
      peutComposer: true,
      peutAffecter: false,
    })
  })

  it('le chef de chantier compose et affecte', () => {
    expect(pour('CHEF_CHANTIER')).toEqual({
      peutConsulter: true,
      peutComposer: true,
      peutAffecter: true,
    })
  })

  it('le responsable technique consulte et affecte', () => {
    expect(pour('RESPONSABLE_TECHNIQUE')).toEqual({
      peutConsulter: true,
      peutComposer: false,
      peutAffecter: true,
    })
  })

  it('la direction ne voit pas les équipes', () => {
    expect(pour('DIRECTION').peutConsulter).toBe(false)
  })
})
