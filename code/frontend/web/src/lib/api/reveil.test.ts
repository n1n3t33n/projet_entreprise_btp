import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import {
  CHEMIN_VIVACITE,
  DELAI_REVEIL_MS,
  installerReessaiApresReveil,
  estSansReponse,
} from '@/lib/api/reveil'

type Reponse = 'ok' | 'delai' | 'reseau'

/** Client de test : chaque appel suit le scénario prévu pour son adresse. */
function clientDeTest(scenarios: Record<string, Reponse[]>) {
  const appels: InternalAxiosRequestConfig[] = []
  const adaptateur: AxiosAdapter = (config) => {
    appels.push(config)
    const suite = scenarios[config.url ?? ''] ?? []
    const reponse = suite.length > 1 ? suite.shift() : suite[0]
    if (reponse === 'delai') {
      return Promise.reject(new AxiosError('timeout', AxiosError.ECONNABORTED, config))
    }
    if (reponse === 'reseau') {
      return Promise.reject(new AxiosError('Network Error', AxiosError.ERR_NETWORK, config))
    }
    return Promise.resolve({
      data: { ok: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    })
  }
  const client = axios.create({ adapter: adaptateur, timeout: 15000 })
  installerReessaiApresReveil(client)
  const vers = (url: string) => appels.filter((appel) => appel.url === url)
  return { client, appels, vers }
}

describe('estSansReponse', () => {
  it('reconnaît un délai dépassé et un réseau coupé', () => {
    expect(estSansReponse(new AxiosError('timeout', AxiosError.ECONNABORTED))).toBe(true)
    expect(estSansReponse(new AxiosError('Network Error', AxiosError.ERR_NETWORK))).toBe(true)
  })

  it('écarte une réponse du serveur, une annulation et une erreur ordinaire', () => {
    const avecReponse = new AxiosError('503', AxiosError.ERR_BAD_RESPONSE, undefined, undefined, {
      data: null,
      status: 503,
      statusText: '',
      headers: {},
      config: { headers: new axios.AxiosHeaders() },
    })
    expect(estSansReponse(avecReponse)).toBe(false)
    expect(estSansReponse(new axios.CanceledError())).toBe(false)
    expect(estSansReponse(new Error('autre'))).toBe(false)
  })
})

describe('réessai après le réveil du serveur', () => {
  it('une lecture sans réponse réveille le serveur puis est rejouée', async () => {
    const { client, vers } = clientDeTest({
      '/donnees': ['delai', 'ok'],
      [CHEMIN_VIVACITE]: ['ok'],
    })

    const reponse = await client.get('/donnees')

    expect(reponse.data).toEqual({ ok: true })
    expect(vers('/donnees')).toHaveLength(2)
    expect(vers(CHEMIN_VIVACITE)).toHaveLength(1)
    // Le réveil attend plus longtemps qu'un appel ordinaire.
    expect(vers(CHEMIN_VIVACITE)[0]?.timeout).toBe(DELAI_REVEIL_MS)
  })

  it('une écriture n’est jamais rejouée : elle a pu être reçue', async () => {
    const { client, vers } = clientDeTest({ '/donnees': ['delai'], [CHEMIN_VIVACITE]: ['ok'] })

    await expect(client.post('/donnees', {})).rejects.toThrow('timeout')
    expect(vers('/donnees')).toHaveLength(1)
    expect(vers(CHEMIN_VIVACITE)).toHaveLength(0)
  })

  it('un serveur injoignable rend l’erreur d’origine, sans rejouer', async () => {
    const { client, vers } = clientDeTest({ '/donnees': ['reseau'], [CHEMIN_VIVACITE]: ['reseau'] })

    await expect(client.get('/donnees')).rejects.toThrow('Network Error')
    expect(vers('/donnees')).toHaveLength(1)
  })

  it('la lecture n’est rejouée qu’une fois', async () => {
    const { client, vers } = clientDeTest({ '/donnees': ['delai'], [CHEMIN_VIVACITE]: ['ok'] })

    await expect(client.get('/donnees')).rejects.toThrow('timeout')
    expect(vers('/donnees')).toHaveLength(2)
  })

  it('des lectures simultanées partagent un seul réveil', async () => {
    const { client, vers } = clientDeTest({
      '/a': ['delai', 'ok'],
      '/b': ['delai', 'ok'],
      [CHEMIN_VIVACITE]: ['ok'],
    })

    await Promise.all([client.get('/a'), client.get('/b')])
    expect(vers(CHEMIN_VIVACITE)).toHaveLength(1)
  })
})
