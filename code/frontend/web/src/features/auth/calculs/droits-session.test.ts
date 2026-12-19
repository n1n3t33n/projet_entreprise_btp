import { describe, expect, it } from 'vitest'
import { droitsDeSession } from '@/features/auth/calculs/droits-session'

const droit = (code_permission: string) => {
  const [module = '', ressource = '', action = ''] = code_permission.split('.')
  return { code_permission, module, ressource, action: action.toUpperCase() }
}

describe('droitsDeSession', () => {
  it('garde les écrans ouverts, dans l’ordre du menu', () => {
    const { ecrans } = droitsDeSession([
      droit('ecran.stock.lire'),
      droit('ecran.tableau-de-bord.lire'),
      droit('api.stock.lire'),
    ])
    expect(ecrans).toEqual(['tableau-de-bord', 'stock'])
  })

  it('ignore un écran inconnu du web et une permission d’écran autre que la lecture', () => {
    const { ecrans } = droitsDeSession([
      droit('ecran.ancien-ecran.lire'),
      droit('ecran.stock.creer'),
    ])
    expect(ecrans).toEqual([])
  })

  it('garde chaque code de permission une seule fois', () => {
    const { permissions } = droitsDeSession([
      droit('api.droits.lire'),
      droit('api.droits.lire'),
      droit('ecran.stock.lire'),
    ])
    expect(permissions).toEqual(['api.droits.lire', 'ecran.stock.lire'])
  })
})
