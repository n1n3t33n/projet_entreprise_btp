/*
  Table de routes de simulation du module « équipes et affectation »
  (EF-REF-06) : mêmes chemins et mêmes refus que `domaines/identite/api`
  (équipes) et `domaines/avancement/api` (fiches de route). Renvoie
  `undefined` si aucune route ne correspond.
*/

import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import {
  affecter,
  ajouterMembre,
  candidats,
  creerEquipe,
  listerEquipes,
  listerFiches,
  listerMembres,
  modifierEquipe,
  modifierMembre,
} from '@/lib/mocks/equipes-grand-bassam'

function reponse<T>(config: InternalAxiosRequestConfig, data: T, status = 200): AxiosResponse<T> {
  return { data, status, statusText: 'OK', headers: {}, config } as AxiosResponse<T>
}

function corpsJson(config: InternalAxiosRequestConfig): Record<string, unknown> {
  if (typeof config.data === 'string') {
    try {
      return JSON.parse(config.data) as Record<string, unknown>
    } catch {
      return {}
    }
  }
  return config.data && typeof config.data === 'object'
    ? (config.data as Record<string, unknown>)
    : {}
}

function texte(valeur: unknown): string {
  return typeof valeur === 'string' ? valeur : ''
}

/** Rend le résultat, ou le refus au format d'erreur du serveur. */
function resultat<T extends object>(
  config: InternalAxiosRequestConfig,
  valeur: T | { statut: number; motif: string; message: string },
  status = 200,
): AxiosResponse<unknown> {
  if ('motif' in valeur && 'statut' in valeur && typeof valeur.statut === 'number') {
    return reponse(config, { motif: valeur.motif, message: valeur.message }, valeur.statut)
  }
  return reponse(config, valeur, status)
}

export function routerEquipes(
  config: InternalAxiosRequestConfig,
): AxiosResponse<unknown> | undefined {
  const methode = (config.method ?? 'get').toLowerCase()
  const url = config.url ?? ''
  const corps = corpsJson(config)

  if (url === '/equipes') {
    if (methode === 'get') return reponse(config, listerEquipes())
    if (methode === 'post') {
      return resultat(config, creerEquipe(texte(corps.code), texte(corps.libelle)), 201)
    }
  }
  if (methode === 'get' && url === '/equipes/candidats') {
    return reponse(config, candidats())
  }

  const membre = url.match(/^\/equipes\/([^/]+)\/membres\/([^/]+)$/)
  if (methode === 'put' && membre) {
    const dateFin = typeof corps.date_fin === 'string' ? corps.date_fin : null
    return resultat(
      config,
      modifierMembre(membre[1] ?? '', membre[2] ?? '', corps.est_chef_equipe === true, dateFin),
    )
  }
  const membres = url.match(/^\/equipes\/([^/]+)\/membres$/)
  if (membres) {
    if (methode === 'get') return reponse(config, listerMembres(membres[1] ?? ''))
    if (methode === 'post') {
      return resultat(
        config,
        ajouterMembre(
          membres[1] ?? '',
          texte(corps.utilisateur_id_utilisateur),
          corps.est_chef_equipe === true,
        ),
        201,
      )
    }
  }
  const equipe = url.match(/^\/equipes\/([^/]+)$/)
  if (methode === 'put' && equipe) {
    return resultat(
      config,
      modifierEquipe(equipe[1] ?? '', texte(corps.libelle), corps.actif !== false),
    )
  }

  if (methode === 'get' && url === '/fiches-route') {
    const params = (config.params ?? {}) as Record<string, unknown>
    return reponse(config, listerFiches(texte(params.technicien) || undefined))
  }
  if (methode === 'post' && url === '/fiches-route/affectations') {
    const ids = Array.isArray(corps.etapes)
      ? corps.etapes.filter((id): id is string => typeof id === 'string')
      : []
    const datePrevue = typeof corps.date_prevue === 'string' ? corps.date_prevue : null
    return resultat(config, affecter(ids, texte(corps.technicien_id_utilisateur), datePrevue))
  }

  return undefined
}
