/*
  Table de routes de simulation des inventaires (EF-STK-08) : liste, détail
  et décision sur un écart. Renvoie `undefined` si aucune route ne correspond.
*/

import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import {
  deciderLigneMock,
  lireInventaireMock,
  listerInventairesMock,
} from '@/lib/mocks/inventaires-grand-bassam'

function reponse<T>(config: InternalAxiosRequestConfig, data: T, status = 200): AxiosResponse<T> {
  return { data, status, statusText: 'OK', headers: {}, config } as AxiosResponse<T>
}

const INTROUVABLE = { motif: 'INTROUVABLE', message: 'Cet inventaire est introuvable.' }

function decisionDuCorps(config: InternalAxiosRequestConfig): string {
  const corps: unknown = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
  const decision = (corps as { decision?: unknown } | null)?.decision
  return typeof decision === 'string' ? decision : ''
}

export function routerInventaires(
  config: InternalAxiosRequestConfig,
): AxiosResponse<unknown> | undefined {
  const methode = (config.method ?? 'get').toLowerCase()
  const url = (config.url ?? '').split('?')[0] ?? ''

  if (methode === 'get' && url === '/inventaires') {
    return reponse(config, listerInventairesMock())
  }

  const detail = url.match(/^\/inventaires\/([^/]+)$/)
  if (methode === 'get' && detail) {
    const inventaire = lireInventaireMock(detail[1] ?? '')
    return inventaire ? reponse(config, inventaire) : reponse(config, INTROUVABLE, 404)
  }

  const validation = url.match(/^\/inventaires\/([^/]+)\/lignes\/([^/]+)\/validation$/)
  if (methode === 'post' && validation) {
    const inventaire = deciderLigneMock(
      validation[1] ?? '',
      validation[2] ?? '',
      decisionDuCorps(config),
    )
    return inventaire ? reponse(config, inventaire) : reponse(config, INTROUVABLE, 404)
  }

  return undefined
}
