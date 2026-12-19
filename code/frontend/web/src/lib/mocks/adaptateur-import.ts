/*
  Table de routes de simulation de l'import CSV des référentiels (EF-ADM-02).
  Renvoie `undefined` si aucune route ne correspond.

  Mêmes réponses que le serveur : rapport (200), fichier refusé en bloc (400
  DONNEES_INVALIDES, raison sur `contenu`), aucune ligne valide à la
  confirmation (409 RIEN_A_IMPORTER). La confirmation est journalisée
  (EF-AUT-08), comme la révocation d'un appareil.
*/

import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { analyserImportMock } from '@/lib/mocks/import-csv-grand-bassam'
import { consignerAudit } from '@/lib/mocks/audit-grand-bassam'
import { estCibleImport } from '@/features/admin/config/import-csv'

function reponse<T>(config: InternalAxiosRequestConfig, data: T, status = 200): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: 'OK',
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

const CIBLE_INCONNUE = {
  motif: 'DONNEES_INVALIDES',
  message: 'Certaines informations sont manquantes ou incorrectes.',
  details: { cible: ["Ce référentiel ne s'importe pas par fichier."] },
}

export function routerImport(
  config: InternalAxiosRequestConfig,
): AxiosResponse<unknown> | undefined {
  const methode = (config.method ?? 'get').toLowerCase()
  const url = config.url ?? ''
  const estAnalyse = url === '/import/analyse'
  if (methode !== 'post' || (!estAnalyse && url !== '/import/confirmation')) {
    return undefined
  }

  const corps = corpsJson(config)
  const cible = corps.cible
  const contenu = typeof corps.contenu === 'string' ? corps.contenu : ''
  if (!estCibleImport(cible)) {
    return reponse(config, CIBLE_INCONNUE, 400)
  }
  const analyse = analyserImportMock(cible, contenu)
  if (!analyse.ok) {
    return reponse(config, analyse.erreur, 400)
  }
  if (estAnalyse) {
    return reponse(config, analyse.rapport)
  }

  const nombre = analyse.rapport.nombre_valides
  if (nombre === 0) {
    return reponse(
      config,
      { motif: 'RIEN_A_IMPORTER', message: 'Aucune ligne valide à importer.' },
      409,
    )
  }
  consignerAudit({
    action: 'IMPORT_CSV',
    typeObjet: 'referentiel',
    idObjet: cible,
    resume: `Import de ${nombre} ligne(s) « ${cible} » par fichier CSV`,
  })
  return reponse(config, { cible, nombre_importees: nombre })
}
