import axios, { type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { demarrerMaintienEveil, INTERVALLE_MAINTIEN_MS } from '@/lib/api/maintien-eveil'
import { CHEMIN_VIVACITE } from '@/lib/api/reveil'

function clientDeTest() {
  const appels: InternalAxiosRequestConfig[] = []
  const adaptateur: AxiosAdapter = (config) => {
    appels.push(config)
    return Promise.resolve({ data: {}, status: 200, statusText: 'OK', headers: {}, config })
  }
  return { client: axios.create({ adapter: adaptateur }), appels }
}

describe('maintien éveillé du serveur de démonstration', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('visite la route de vivacité à chaque intervalle, sous la mise en veille de 15 min', async () => {
    const { client, appels } = clientDeTest()
    const arreter = demarrerMaintienEveil(client)

    expect(INTERVALLE_MAINTIEN_MS).toBeLessThan(15 * 60_000)
    expect(appels).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(INTERVALLE_MAINTIEN_MS * 2)
    expect(appels.map((appel) => appel.url)).toEqual([CHEMIN_VIVACITE, CHEMIN_VIVACITE])
    arreter()
  })

  it('cesse toute visite une fois arrêté', async () => {
    const { client, appels } = clientDeTest()
    demarrerMaintienEveil(client, 1000)()

    await vi.advanceTimersByTimeAsync(5000)
    expect(appels).toHaveLength(0)
  })
})
