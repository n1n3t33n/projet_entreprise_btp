/*
  Table de routes de simulation de la connexion et des comptes. Renvoie
  `undefined` si aucune route ne correspond.
*/

import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import {
  creerCompteMock,
  listerAcquereursMock,
  listerComptes,
  refusRattachement,
  listerPerimetres,
  modifierCompteMock,
  profilMock,
  refusMotDePasse,
  tenterConnexion,
} from '@/lib/mocks/auth-grand-bassam'

function reponse<T>(config: InternalAxiosRequestConfig, data: T, status = 200): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: status === 204 ? 'No Content' : 'OK',
    headers: {},
    config,
  } as AxiosResponse<T>
}

function corpsJson(config: InternalAxiosRequestConfig): Record<string, unknown> {
  if (typeof config.data === 'string') {
    try {
      return JSON.parse(config.data) as Record<string, unknown>
    } catch {
      return {}
    }
  }
  if (config.data && typeof config.data === 'object') {
    return config.data as Record<string, unknown>
  }
  return {}
}

/**
 * Échec HTTP tel qu'axios le rejette, avec son corps : la couche d'accès le
 * traite comme une vraie réponse d'erreur du serveur.
 */
function echec(config: InternalAxiosRequestConfig, corps: unknown, status: number): never {
  const message =
    corps && typeof corps === 'object' && 'message' in corps ? String(corps.message) : 'Erreur'
  throw Object.assign(new Error(message), {
    isAxiosError: true,
    config,
    response: reponse(config, corps, status),
  })
}

export function routerAuth(config: InternalAxiosRequestConfig): AxiosResponse<unknown> | undefined {
  const methode = (config.method ?? 'get').toLowerCase()
  const url = config.url ?? ''

  if (methode === 'post' && url === '/auth/connexion') {
    const resultat = tenterConnexion(corpsJson(config))
    if (resultat.ok) {
      return reponse(config, resultat.session)
    }
    return echec(config, resultat.echec, resultat.statut)
  }

  if (methode === 'get' && url === '/auth/moi') {
    // Le jeton a déjà été contrôlé par l'adaptateur (`refusSansSession`).
    return reponse(config, profilMock(String(config.headers.get('Authorization') ?? '')))
  }

  if (methode === 'post' && url === '/auth/deconnexion') {
    return reponse(config, null, 204)
  }

  if (methode === 'get' && url === '/auth/perimetres') {
    return reponse(config, listerPerimetres())
  }

  if (methode === 'get' && url === '/auth/acquereurs') {
    return reponse(config, listerAcquereursMock())
  }

  if (methode === 'get' && url === '/auth/comptes') {
    return reponse(config, listerComptes())
  }

  if (methode === 'post' && url === '/auth/comptes') {
    const corps = corpsJson(config)
    const refus = refusMotDePasse(corps, true) ?? refusRattachement(corps, null)
    return refus ? echec(config, refus, 400) : reponse(config, creerCompteMock(corps), 201)
  }

  const compteMatch = url.match(/^\/auth\/comptes\/([^/]+)$/)
  if (methode === 'put' && compteMatch) {
    const refus =
      refusMotDePasse(corpsJson(config), false) ??
      refusRattachement(corpsJson(config), compteMatch[1] ?? null)
    if (refus) {
      return echec(config, refus, 400)
    }
    const compte = modifierCompteMock(compteMatch[1] ?? '', corpsJson(config))
    return compte ? reponse(config, compte) : reponse(config, null, 404)
  }

  return undefined
}
