/*
  Adaptateur de simulation pour axios.

  Remplace le transport réseau du client partagé par une table de routes servie
  depuis les données de Grand-Bassam. Les composants et la couche `api` ne
  changent pas : seul le client sait qu'il répond en local. Une courte latence
  est ajoutée pour que les écrans exercent leurs états d'attente.
*/

import { AxiosError } from 'axios'
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import {
  annulerMouvementMock,
  appliquerMouvement,
  construireArborescence,
  construireLignesStock,
  deciderMouvementMock,
  definirSeuilsMock,
  listerAlertesMock,
  listerMouvementsArticle,
  listerMouvementsAValider,
  MAGASIN_PILOTE,
  TYPES_MOUVEMENT,
  type AuteurMock,
  type EntreeMouvementMock,
  type ResultatMouvementMock,
} from '@/lib/mocks/donnees-grand-bassam'
import { routerAvancement } from '@/lib/mocks/adaptateur-avancement'
import { listerLogementsDestination } from '@/lib/mocks/avancement-grand-bassam'
import { routerAuth } from '@/lib/mocks/adaptateur-auth'
import { profilMock } from '@/lib/mocks/auth-grand-bassam'
import { routerDroits } from '@/lib/mocks/adaptateur-droits'
import { routerPilotage } from '@/lib/mocks/adaptateur-pilotage'
import { routerReferentiels } from '@/lib/mocks/adaptateur-referentiels'
import { routerGammes } from '@/lib/mocks/adaptateur-gammes'
import { routerParametrage } from '@/lib/mocks/adaptateur-parametrage'
import { routerAppareils } from '@/lib/mocks/adaptateur-appareils'
import { routerAudit } from '@/lib/mocks/adaptateur-audit'
import { routerReglages } from '@/lib/mocks/adaptateur-reglages'
import { routerImport } from '@/lib/mocks/adaptateur-import'
import { routerEquipes } from '@/lib/mocks/adaptateur-equipes'
import { routerAcquereur } from '@/lib/mocks/adaptateur-acquereur'
import { routerInventaires } from '@/lib/mocks/adaptateur-inventaires'
import { routerNotifications } from '@/lib/mocks/adaptateur-notifications'

/**
 * Latence simulée par défaut : aucune. Une réponse rapide reste rapide ; on
 * n'ajoute jamais d'attente artificielle pour « montrer » un chargement.
 */
const LATENCE_PAR_DEFAUT_MS = 0

/**
 * Latence simulée, réglable par `VITE_MOCK_LATENCE_MS` pour observer les
 * états d'attente (3000 montre l'indicateur, 7000 ajoute la phrase).
 * Une valeur absente ou invalide garde la latence par défaut.
 */
function lireLatence(): number {
  const brute = import.meta.env.VITE_MOCK_LATENCE_MS
  const valeur = Number(brute)
  return brute && Number.isFinite(valeur) && valeur >= 0 ? valeur : LATENCE_PAR_DEFAUT_MS
}

const LATENCE_MS = lireLatence()

/** Attend `ms` millisecondes ; sans latence, ne retarde rien. */
async function attendre(ms: number): Promise<void> {
  if (ms <= 0) {
    return
  }
  await new Promise((resoudre) => {
    setTimeout(resoudre, ms)
  })
}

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

function texteOuNul(valeur: unknown): string | null {
  return typeof valeur === 'string' ? valeur : null
}

/** Auteur d'une écriture : le compte de la session simulée. */
function auteurDe(config: InternalAxiosRequestConfig): AuteurMock {
  const profil = profilMock(String(config.headers.get('Authorization') ?? ''))
  const compte = profil?.utilisateur
  return compte
    ? { id: compte.id_utilisateur, nom: `${compte.prenom} ${compte.nom}` }
    : { id: 'INCONNU', nom: 'Compte inconnu' }
}

/** Réponse d'une écriture du journal : le mouvement, ou le refus au format du serveur. */
function reponseMouvement(
  config: InternalAxiosRequestConfig,
  resultat: ResultatMouvementMock,
): AxiosResponse<unknown> {
  if (!resultat.ok) {
    return reponse(config, resultat.corps, resultat.statut)
  }
  return reponse(config, resultat.mouvement, resultat.cree ? 201 : 200)
}

/**
 * Résout une requête contre les données de démonstration.
 *
 * Renvoie `undefined` si aucune route ne correspond, pour que l'appelant
 * signale une route non simulée.
 */
function router(config: InternalAxiosRequestConfig): AxiosResponse<unknown> | undefined {
  const methode = (config.method ?? 'get').toLowerCase()
  const url = config.url ?? ''

  if (methode === 'get' && url === '/magasins') {
    return reponse(config, [MAGASIN_PILOTE])
  }

  const logementsMatch = url.match(/^\/chantiers\/([^/]+)\/logements$/)
  if (methode === 'get' && logementsMatch) {
    return reponse(config, listerLogementsDestination(logementsMatch[1] ?? ''))
  }

  if (methode === 'get' && url === '/types-mouvement') {
    return reponse(config, TYPES_MOUVEMENT)
  }

  if (methode === 'get' && url === '/stock/arborescence') {
    return reponse(config, construireArborescence())
  }

  if (methode === 'get' && /^\/magasins\/[^/]+\/stock$/.test(url)) {
    return reponse(config, construireLignesStock())
  }

  const mouvementsMatch = url.match(/^\/magasins\/[^/]+\/articles\/([^/]+)\/mouvements$/)
  if (methode === 'get' && mouvementsMatch) {
    const idArticle = mouvementsMatch[1] ?? ''
    return reponse(config, listerMouvementsArticle(idArticle))
  }

  if (methode === 'get' && url === '/stock/alertes') {
    return reponse(config, listerAlertesMock())
  }

  if (methode === 'get' && url === '/mouvements/a-valider') {
    return reponse(config, listerMouvementsAValider())
  }

  const decisionMatch = url.match(/^\/mouvements\/([^/]+)\/validation$/)
  if (methode === 'post' && decisionMatch) {
    const corps = corpsJson(config)
    const resultat = deciderMouvementMock(
      decisionMatch[1] ?? '',
      texte(corps.decision),
      texteOuNul(corps.motif),
      auteurDe(config).id,
    )
    // Une décision rend le mouvement mis à jour (200), jamais une création.
    return resultat.ok ? reponse(config, resultat.mouvement) : reponseMouvement(config, resultat)
  }

  const annulationMatch = url.match(/^\/mouvements\/([^/]+)\/annulation$/)
  if (methode === 'post' && annulationMatch) {
    const corps = corpsJson(config)
    return reponseMouvement(
      config,
      annulerMouvementMock(annulationMatch[1] ?? '', texte(corps.motif), auteurDe(config)),
    )
  }

  if (methode === 'post' && url === '/mouvements') {
    const corps = corpsJson(config)
    const entree: EntreeMouvementMock = {
      uuid: texteOuNul(corps.uuid),
      article_id_article: texte(corps.article_id_article),
      magasin_id_magasin: texte(corps.magasin_id_magasin),
      type_mouvement_code_type_mouvement: texte(corps.type_mouvement_code_type_mouvement),
      quantite_saisie: texte(corps.quantite_saisie),
      logement_id_logement:
        typeof corps.logement_id_logement === 'string' ? corps.logement_id_logement : null,
      reference_externe:
        typeof corps.reference_externe === 'string' ? corps.reference_externe : null,
      motif: typeof corps.motif === 'string' ? corps.motif : null,
    }
    return reponseMouvement(config, appliquerMouvement(entree, auteurDe(config)))
  }

  const seuilMatch = url.match(/^\/magasins\/[^/]+\/articles\/([^/]+)\/seuil$/)
  if (methode === 'put' && seuilMatch) {
    const corps = corpsJson(config)
    const idArticle = seuilMatch[1] ?? ''
    definirSeuilsMock(
      idArticle,
      Number.parseFloat(texte(corps.seuil_minimal)) || 0,
      Number.parseFloat(texte(corps.seuil_critique)) || 0,
    )
    return reponse(config, null, 204)
  }

  return undefined
}

/** Seule route servie sans session, comme sur le serveur (EF-AUT-07). */
const ROUTE_PUBLIQUE = '/auth/connexion'

/**
 * Refus d'une requête sans jeton reconnu, comme le serveur : 401 avec le
 * motif JETON_INVALIDE. `undefined` si la requête peut passer.
 */
function refusSansSession(config: InternalAxiosRequestConfig): AxiosResponse | undefined {
  if (config.url === ROUTE_PUBLIQUE) {
    return undefined
  }
  const entete = String(config.headers.get('Authorization') ?? '')
  return profilMock(entete)
    ? undefined
    : reponse(config, { motif: 'JETON_INVALIDE', message: "Votre session n'est plus valide." }, 401)
}

export const adaptateurMock: AxiosAdapter = async (config) => {
  await attendre(LATENCE_MS)
  // On essaie successivement les routes du stock, des inventaires, des notifications, de l'avancement, du
  // pilotage, des référentiels, des gammes, du paramétrage, des réglages, des
  // appareils, du journal d'audit, de l'import CSV, des équipes, de l'espace acquéreur, des
  // droits puis de l'authentification : chaque module apporte sa table de
  // routes, le client reste unique.
  const resultat =
    refusSansSession(config) ??
    router(config) ??
    routerInventaires(config) ??
    routerNotifications(config) ??
    routerAvancement(config) ??
    routerPilotage(config) ??
    routerReferentiels(config) ??
    routerGammes(config) ??
    routerParametrage(config) ??
    routerReglages(config) ??
    routerAppareils(config) ??
    routerAudit(config) ??
    routerImport(config) ??
    routerEquipes(config) ??
    routerAcquereur(config) ??
    routerDroits(config) ??
    routerAuth(config)
  if (!resultat) {
    throw new Error(`Route non simulée : ${config.method?.toUpperCase()} ${config.url}`)
  }
  // Comme le vrai client : une réponse hors succès (400, 404…) devient une
  // erreur, sinon un refus simulé passerait pour un enregistrement réussi.
  const valider = config.validateStatus
  if (valider && !valider(resultat.status)) {
    throw new AxiosError(
      `Request failed with status code ${resultat.status}`,
      resultat.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      undefined,
      resultat,
    )
  }
  return resultat
}
