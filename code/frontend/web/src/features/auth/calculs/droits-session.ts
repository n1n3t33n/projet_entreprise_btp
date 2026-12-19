/*
  Droits de la personne connectée, tirés de la réponse du serveur.

  La connexion (`POST /auth/connexion`) et le profil (`GET /auth/moi`)
  renvoient les droits effectifs du compte : ses permissions de lecture
  d'écran (`ecran.<écran>.lire`, module « ecran ») et ses permissions d'API.
  Le menu et la garde de route s'en servent : chaque compte connaît ses propres
  accès sans avoir besoin de lire toute la matrice, que seul l'administrateur
  peut consulter (`api.droits.lire`).
*/

import { ECRANS, EST_ID_ECRAN, type IdEcran } from '@/config/navigation'

/** Droit effectif tel que le serveur le sert (forme minimale utile au web). */
export type DroitEffectifBrut = {
  code_permission: string
  module: string
  ressource: string
  action: string
}

export type DroitsSession = {
  /** Écrans ouverts au compte, dans l'ordre du menu. */
  ecrans: IdEcran[]
  /** Codes de toutes ses permissions, pour décider d'une action précise. */
  permissions: string[]
}

/** Permission qui ouvre la lecture de la matrice complète des droits. */
export const PERMISSION_LIRE_DROITS = 'api.droits.lire'

export function droitsDeSession(droits: readonly DroitEffectifBrut[]): DroitsSession {
  const ouverts = new Set<string>(
    droits
      .filter((droit) => droit.module === 'ecran' && droit.action === 'LIRE')
      .map((droit) => droit.ressource)
      .filter(EST_ID_ECRAN),
  )
  return {
    ecrans: ECRANS.map((ecran) => ecran.id).filter((id) => ouverts.has(id)),
    permissions: [...new Set(droits.map((droit) => droit.code_permission))],
  }
}

/** Répond à « ce compte détient-il cette permission ? » (code `module.ressource.action`). */
export type VerifierPermission = (code: string) => boolean

/** Vérificateur sur les permissions d'une session (aucune si pas de session). */
export function verificateurPermissions(permissions: readonly string[]): VerifierPermission {
  const accordees = new Set(permissions)
  return (code) => accordees.has(code)
}

/** Vrai si toutes ces permissions sont accordées (une action en exige parfois plusieurs). */
export function toutesAccordees(peut: VerifierPermission, codes: readonly string[]): boolean {
  return codes.every((code) => peut(code))
}
