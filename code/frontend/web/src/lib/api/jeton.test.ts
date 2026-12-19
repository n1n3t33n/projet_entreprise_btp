import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  definirJeton,
  doitSignalerExpiration,
  siSessionExpiree,
  signalerSessionExpiree,
} from '@/lib/api/jeton'

afterEach(() => {
  definirJeton(null)
  siSessionExpiree(null)
})

describe('doitSignalerExpiration', () => {
  it('signale un 401 sur un appel ordinaire', () => {
    expect(doitSignalerExpiration(401, '/stock/articles')).toBe(true)
  })

  it('ignore les autres statuts', () => {
    expect(doitSignalerExpiration(403, '/stock/articles')).toBe(false)
    expect(doitSignalerExpiration(500, '/stock/articles')).toBe(false)
    expect(doitSignalerExpiration(undefined, '/stock/articles')).toBe(false)
  })

  it('ne confond pas un mauvais mot de passe ou une déconnexion avec une session expirée', () => {
    expect(doitSignalerExpiration(401, '/auth/connexion')).toBe(false)
    expect(doitSignalerExpiration(401, '/auth/deconnexion')).toBe(false)
  })
})

describe('signalerSessionExpiree', () => {
  it('prévient la session ouverte', () => {
    const gestionnaire = vi.fn()
    siSessionExpiree(gestionnaire)
    definirJeton('JETON')
    signalerSessionExpiree()
    expect(gestionnaire).toHaveBeenCalledOnce()
  })

  it('ne fait rien quand aucune session n’est ouverte', () => {
    const gestionnaire = vi.fn()
    siSessionExpiree(gestionnaire)
    signalerSessionExpiree()
    expect(gestionnaire).not.toHaveBeenCalled()
  })
})
