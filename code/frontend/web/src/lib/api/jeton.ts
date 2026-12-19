/*
  Jeton de la session en cours, partagé par toutes les requêtes.

  Le serveur authentifie chaque appel par « Authorization: Bearer <jeton> »
  (aucun cookie sur l'API). Le jeton vit ici, hors de React : l'intercepteur du
  client HTTP le lit à chaque requête, sans dépendre de l'ordre de rendu des
  composants. Seul `SessionProvider` le pose et l'efface.

  Une réponse 401 sur un appel ordinaire veut dire que la session n'est plus
  valable (durée dépassée, durée raccourcie par l'administrateur, compte
  désactivé) : le client le signale, et la session se ferme.
*/

let jeton: string | null = null
let surExpiration: (() => void) | null = null

/** Pose le jeton de la session ouverte, ou l'efface (`null`). */
export function definirJeton(valeur: string | null): void {
  jeton = valeur
}

export function jetonCourant(): string | null {
  return jeton
}

/** Inscrit ce qu'il faut faire quand le serveur refuse la session. */
export function siSessionExpiree(gestionnaire: (() => void) | null): void {
  surExpiration = gestionnaire
}

/** Routes où un 401 est une réponse normale, pas une session expirée. */
const ROUTES_SANS_SESSION = ['/auth/connexion', '/auth/deconnexion']

/**
 * Vrai si cette réponse annonce une session devenue invalide.
 *
 * Un 401 de la connexion signifie « mauvais identifiants » ; celui de la
 * déconnexion arrive après coup et ne doit rien refermer.
 */
export function doitSignalerExpiration(
  statut: number | undefined,
  url: string | undefined,
): boolean {
  if (statut !== 401) {
    return false
  }
  return !ROUTES_SANS_SESSION.some((route) => (url ?? '').endsWith(route))
}

/** Prévient la session ouverte que le serveur ne la reconnaît plus. */
export function signalerSessionExpiree(): void {
  if (jeton !== null) {
    surExpiration?.()
  }
}
