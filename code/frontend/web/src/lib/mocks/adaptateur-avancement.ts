/*
  Table de routes de simulation du module avancement. Résout une requête contre
  les données de Grand-Bassam ; renvoie `undefined` si aucune route ne
  correspond, pour laisser la main à l'appelant.
*/

import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import {
  appliquerBlocage,
  appliquerValidation,
  construireEtapesAValider,
  construireEtapesLogement,
  construireLignesLogement,
  construireSynthese,
  listerEvenementsEtape,
  MOTIFS_BLOCAGE,
  ZONES,
  type ActeurAvancement,
  type ResultatAvancement,
} from '@/lib/mocks/avancement-grand-bassam'
import { profilMock } from '@/lib/mocks/auth-grand-bassam'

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

function texte(valeur: unknown): string {
  return typeof valeur === 'string' ? valeur : ''
}

/** Auteur d'une écriture : le compte de la session simulée. */
function acteurDe(config: InternalAxiosRequestConfig): ActeurAvancement {
  const compte = profilMock(String(config.headers.get('Authorization') ?? ''))?.utilisateur
  return compte
    ? { id: compte.id_utilisateur, nom: `${compte.prenom} ${compte.nom}` }
    : { id: 'INCONNU', nom: 'Compte inconnu' }
}

/** L'événement créé (201), ou le refus au format du serveur (400, 403, 409). */
function reponseEcriture(
  config: InternalAxiosRequestConfig,
  resultat: ResultatAvancement,
): AxiosResponse<unknown> {
  return resultat.ok
    ? reponse(config, resultat.evenement, 201)
    : reponse(config, resultat.corps, resultat.statut)
}

export function routerAvancement(
  config: InternalAxiosRequestConfig,
): AxiosResponse<unknown> | undefined {
  const methode = (config.method ?? 'get').toLowerCase()
  const url = config.url ?? ''

  if (methode === 'get' && url === '/avancement/zones') {
    return reponse(config, ZONES)
  }
  if (methode === 'get' && url === '/avancement/synthese') {
    return reponse(config, construireSynthese())
  }
  if (methode === 'get' && url === '/avancement/logements') {
    return reponse(config, construireLignesLogement())
  }
  if (methode === 'get' && url === '/avancement/etapes-a-valider') {
    return reponse(config, construireEtapesAValider())
  }
  if (methode === 'get' && url === '/motifs-blocage') {
    return reponse(config, MOTIFS_BLOCAGE)
  }

  const etapesMatch = url.match(/^\/logements\/([^/]+)\/etapes$/)
  if (methode === 'get' && etapesMatch) {
    return reponse(config, construireEtapesLogement(etapesMatch[1] ?? ''))
  }

  const evenementsMatch = url.match(/^\/etapes\/([^/]+)\/evenements$/)
  if (methode === 'get' && evenementsMatch) {
    return reponse(config, listerEvenementsEtape(evenementsMatch[1] ?? ''))
  }

  const validationMatch = url.match(/^\/etapes\/([^/]+)\/validation$/)
  if (methode === 'post' && validationMatch) {
    const corps = corpsJson(config)
    const motif = typeof corps.motif === 'string' ? corps.motif : null
    return reponseEcriture(
      config,
      appliquerValidation(validationMatch[1] ?? '', texte(corps.decision), motif, acteurDe(config)),
    )
  }

  const blocageMatch = url.match(/^\/etapes\/([^/]+)\/blocage$/)
  if (methode === 'post' && blocageMatch) {
    const corps = corpsJson(config)
    const commentaire = typeof corps.commentaire === 'string' ? corps.commentaire : null
    const idArticle = typeof corps.article_id_article === 'string' ? corps.article_id_article : null
    return reponseEcriture(
      config,
      appliquerBlocage(
        blocageMatch[1] ?? '',
        texte(corps.code_motif),
        commentaire,
        idArticle,
        acteurDe(config),
      ),
    )
  }

  return undefined
}
