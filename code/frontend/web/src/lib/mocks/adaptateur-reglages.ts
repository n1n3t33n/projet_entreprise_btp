/*
  Table de routes de simulation des réglages de l'application. Renvoie
  `undefined` si aucune route ne correspond.
*/

import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { consignerAudit } from '@/lib/mocks/audit-grand-bassam'
import {
  definirReglageMock,
  listerReglagesMock,
  refusReglage,
  valeursReglagesMock,
} from '@/lib/mocks/reglages-grand-bassam'

const CHEMIN = '/parametrage/application'

function reponse<T>(config: InternalAxiosRequestConfig, data: T, status = 200): AxiosResponse<T> {
  return { data, status, statusText: 'OK', headers: {}, config } as AxiosResponse<T>
}

export function routerReglages(
  config: InternalAxiosRequestConfig,
): AxiosResponse<unknown> | undefined {
  const methode = (config.method ?? 'get').toLowerCase()
  const url = config.url ?? ''

  if (methode === 'get' && url === CHEMIN) {
    return reponse(config, listerReglagesMock())
  }
  if (methode === 'get' && url === `${CHEMIN}/valeurs`) {
    return reponse(config, valeursReglagesMock())
  }
  if (methode !== 'put' || !url.startsWith(`${CHEMIN}/`)) {
    return undefined
  }

  const cle = url.slice(CHEMIN.length + 1)
  const reglage = listerReglagesMock().find((candidat) => candidat.cle === cle)
  if (!reglage) {
    return reponse(config, { motif: 'INTROUVABLE', message: 'Ce réglage est introuvable.' }, 404)
  }
  const { valeur } = JSON.parse(String(config.data)) as { valeur: string | null }
  const refus = refusReglage(reglage, valeur)
  if (refus) {
    return reponse(config, { motif: 'DONNEES_INVALIDES', details: { valeur: [refus] } }, 400)
  }
  // Journalisation de l'action d'administration, comme le serveur (EF-AUT-08).
  consignerAudit({
    action: 'MODIFICATION_REGLAGE',
    typeObjet: 'parametre_application',
    idObjet: cle,
    resume: "Modification d'un réglage de l'application",
  })
  return reponse(config, definirReglageMock(cle, valeur))
}
