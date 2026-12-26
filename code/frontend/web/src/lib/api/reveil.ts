/*
  Réveil du serveur endormi.

  L'hébergement de démonstration (Render, offre gratuite) met l'API en veille
  après 15 minutes sans visite ; la première requête la réveille, ce qui prend
  environ une minute, bien plus que le délai ordinaire du client (15 s). Sans
  précaution, la première action après une pause échouerait donc une fois.

  Règle :
  - une requête restée SANS RÉPONSE (délai dépassé, réseau coupé) déclenche un
    réveil : une lecture de `/sante/vivacite` qui accepte d'attendre
    `DELAI_REVEIL_MS` ;
  - si le serveur répond, une LECTURE (GET, HEAD, OPTIONS) est rejouée une
    seule fois ; une écriture ne l'est jamais, car le serveur a pu la recevoir
    avant que la réponse se perde : c'est à la personne de vérifier puis de
    recommencer ;
  - des requêtes simultanées partagent le même réveil.

  Une réponse du serveur, même en erreur (400, 503…), n'est jamais rejouée :
  le serveur est réveillé et a donné sa réponse.
*/

import axios, { type AxiosInstance, type AxiosResponse } from 'axios'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Marque une requête déjà rejouée, ou le réveil lui-même : pas de nouveau réessai. */
    sansReessaiApresReveil?: boolean
  }
}

/** Attente acceptée pour le réveil : la mise en route d'un serveur gratuit prend jusqu'à une minute. */
export const DELAI_REVEIL_MS = 90_000

/** Route de vivacité : répond sans toucher à la base, donc dès que le processus tourne. */
export const CHEMIN_VIVACITE = '/sante/vivacite'

const METHODES_REJOUABLES = new Set(['get', 'head', 'options'])

/** Réveils en cours, par client : des requêtes simultanées n'en lancent qu'un. */
const reveilsEnCours = new WeakMap<AxiosInstance, Promise<boolean>>()

/** Vrai si la requête n'a reçu aucune réponse (délai dépassé, réseau coupé), hors annulation. */
export function estSansReponse(erreur: unknown): boolean {
  return axios.isAxiosError(erreur) && !axios.isCancel(erreur) && erreur.response === undefined
}

/**
 * Réveille le serveur et rend vrai s'il répond. Ne lève jamais : un serveur
 * injoignable rend faux.
 */
export function reveillerServeur(client: AxiosInstance): Promise<boolean> {
  const enCours = reveilsEnCours.get(client)
  if (enCours) {
    return enCours
  }
  const reveil = client
    .get(CHEMIN_VIVACITE, { timeout: DELAI_REVEIL_MS, sansReessaiApresReveil: true })
    .then(
      () => true,
      () => false,
    )
    .finally(() => reveilsEnCours.delete(client))
  reveilsEnCours.set(client, reveil)
  return reveil
}

/** Branche la règle de réessai sur un client (intercepteur de réponse). */
export function installerReessaiApresReveil(client: AxiosInstance): void {
  client.interceptors.response.use(undefined, async (erreur: unknown): Promise<AxiosResponse> => {
    const config = axios.isAxiosError(erreur) ? erreur.config : undefined
    const rejouable =
      config !== undefined &&
      !config.sansReessaiApresReveil &&
      METHODES_REJOUABLES.has((config.method ?? 'get').toLowerCase()) &&
      estSansReponse(erreur)
    if (!rejouable || !(await reveillerServeur(client))) {
      throw erreur
    }
    return client.request({ ...config, sansReessaiApresReveil: true })
  })
}
