import { describe, expect, it } from 'vitest'
import { basculer, ecrireChoix, estDeplie, lireChoix } from '@/config/menu-deplie'

describe('sous-sections dépliées dans le menu', () => {
  it('déplie par défaut l’écran ouvert, et lui seul', () => {
    expect(estDeplie({}, 'stock', true)).toBe(true)
    expect(estDeplie({}, 'referentiels', false)).toBe(false)
  })

  it('replie l’écran ouvert quand on le demande, sans toucher aux autres', () => {
    const choix = basculer({}, 'stock', true)
    expect(estDeplie(choix, 'stock', true)).toBe(false)
    expect(estDeplie(choix, 'gammes', true)).toBe(true)
  })

  it('déplie un écran fermé, puis le replie au second appui', () => {
    const une = basculer({}, 'referentiels', false)
    expect(estDeplie(une, 'referentiels', false)).toBe(true)
    expect(estDeplie(basculer(une, 'referentiels', false), 'referentiels', false)).toBe(false)
  })

  it('ne modifie pas les choix reçus', () => {
    const choix = { stock: true } as const
    basculer(choix, 'stock', false)
    expect(choix).toEqual({ stock: true })
  })

  it('relit les choix enregistrés et ignore un contenu abîmé', () => {
    expect(lireChoix(ecrireChoix({ stock: false, gammes: true }))).toEqual({
      stock: false,
      gammes: true,
    })
    expect(lireChoix(null)).toEqual({})
    expect(lireChoix('pas du json')).toEqual({})
    expect(lireChoix('[true]')).toEqual({})
    expect(lireChoix('{"stock":"oui","gammes":false}')).toEqual({ gammes: false })
  })
})
