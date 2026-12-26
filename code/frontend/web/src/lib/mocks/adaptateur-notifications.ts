/*
  Table de routes de simulation des notifications du compte connecté
  (EF-NOT-01). Renvoie `undefined` si aucune route ne correspond.
*/

import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { profilMock } from '@/lib/mocks/auth-grand-bassam'
import {
  compterNonLuesMock,
  listerNotificationsMock,
  marquerLuesMock,
} from '@/lib/mocks/notifications-grand-bassam'

const LIMITE_PAR_DEFAUT = 50

function reponse<T>(config: InternalAxiosRequestConfig, data: T, status = 200): AxiosResponse<T> {
  return { data, status, statusText: 'OK', headers: {}, config } as AxiosResponse<T>
}

export function routerNotifications(
  config: InternalAxiosRequestConfig,
): AxiosResponse<unknown> | undefined {
  const methode = (config.method ?? 'get').toLowerCase()
  const url = (config.url ?? '').split('?')[0] ?? ''
  if (!url.startsWith('/notifications')) {
    return undefined
  }
  const compte = profilMock(String(config.headers.get('Authorization') ?? ''))?.utilisateur
  if (!compte) {
    return undefined
  }
  const id = compte.id_utilisateur
  // Un compte sans rôle ne reçoit que les notifications qui lui sont adressées.
  const role = compte.role_code_role ?? ''

  if (methode === 'get' && url === '/notifications/compteur') {
    return reponse(config, { non_lues: compterNonLuesMock(id, role) })
  }
  if (methode === 'get' && url === '/notifications') {
    const limite = Number((config.params as { limite?: unknown } | undefined)?.limite)
    return reponse(
      config,
      listerNotificationsMock(id, role, Number.isInteger(limite) ? limite : LIMITE_PAR_DEFAUT),
    )
  }
  if (methode === 'post' && url === '/notifications/lecture') {
    return reponse(config, { nombre: marquerLuesMock(id, role, null) })
  }
  const lecture = url.match(/^\/notifications\/([^/]+)\/lecture$/)
  if (methode === 'post' && lecture) {
    marquerLuesMock(id, role, lecture[1] ?? '')
    return reponse(config, null, 204)
  }
  return undefined
}
