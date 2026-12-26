/*
  Rôle courant du poste de pilotage.

  Depuis l'arrivée de l'authentification, le rôle n'est plus choisi par
  l'utilisateur : il vient de l'affectation du compte connecté (CL-1
  `AffectationRole`). Ce contexte est alimenté par `SessionProvider` ; les
  modules continuent d'appeler `useRole()` sans connaître la session.

  `ROLES` sert encore à afficher le libellé d'un rôle. `ROLES_COMPTE` y ajoute
  les rôles de terrain : ils n'ouvrent pas de session ici, mais
  l'administrateur crée et gère leurs comptes depuis cet écran.

  Codes : le serveur sert `role.code_role` en majuscules (MPD-1,
  « RESPONSABLE_TECHNIQUE ») ; le web travaille en minuscules. La conversion
  se fait à la frontière, dans la couche d'accès (`roleDepuisApi`,
  `roleVersApi`), jamais dans un écran.
*/

import { createContext, useContext } from 'react'
import { tr } from '@/i18n/tr'

export type Role =
  | 'direction'
  | 'administrateur'
  | 'commercial'
  | 'acquereur'
  | 'responsable_technique'
  // Écran Équipes seulement (EF-REF-06, arbitrage du 2026-12-22) ; le reste
  // de son travail se fait sur l'application mobile.
  | 'chef_chantier'

export const ROLES: { value: Role; libelle: string }[] = [
  { value: 'direction', libelle: tr('Direction') },
  { value: 'administrateur', libelle: tr('Administrateur') },
  { value: 'commercial', libelle: tr('Commercial') },
  { value: 'responsable_technique', libelle: tr('Responsable technique') },
  { value: 'chef_chantier', libelle: tr('Chef de chantier') },
  { value: 'acquereur', libelle: tr('Acquéreur') },
]

export function libelleRole(role: Role): string {
  return ROLES.find((item) => item.value === role)?.libelle ?? role
}

/** Rôles du chantier, servis par l'application mobile. */
export type RoleTerrain = 'magasinier' | 'gestionnaire_stock' | 'technicien'

/** Rôle porté par un compte, quel que soit l'outil qu'il utilise. */
export type RoleCompte = Role | RoleTerrain

export const ROLES_COMPTE: { value: RoleCompte; libelle: string }[] = [
  ...ROLES,
  { value: 'gestionnaire_stock', libelle: tr('Gestionnaire de stock') },
  { value: 'magasinier', libelle: tr('Magasinier') },
  { value: 'technicien', libelle: tr('Technicien') },
]

/** Libellé d'un rôle ; « Sans accès » pour un membre d'équipe sans rôle. */
export function libelleRoleCompte(role: RoleCompte | null): string {
  if (role === null) {
    return tr('Sans accès')
  }
  return ROLES_COMPTE.find((item) => item.value === role)?.libelle ?? role
}

/** Vrai si ce rôle ouvre une session sur le poste de pilotage. */
export function estRoleWeb(role: RoleCompte | null): role is Role {
  return ROLES.some((item) => item.value === role)
}

/** Vrai si ce code (minuscules) désigne un rôle du poste de pilotage. */
export function estCodeRoleWeb(code: string): boolean {
  return ROLES.some((item) => item.value === code)
}

/** Code de rôle servi par l'API (majuscules) → code du web (minuscules). */
export function codeRoleDepuisApi(code: string): string {
  return code.toLowerCase()
}

/** Code de rôle du web → code attendu par l'API. */
export function roleVersApi(code: string): string {
  return code.toUpperCase()
}

/** Rôle d'un compte servi par l'API, ou `null` s'il est inconnu du web. */
export function roleDepuisApi(code: string): RoleCompte | null {
  const local = codeRoleDepuisApi(code)
  return ROLES_COMPTE.find((item) => item.value === local)?.value ?? null
}

export type RoleContexteValeur = {
  role: Role
}

export const RoleContexte = createContext<RoleContexteValeur | null>(null)

export function useRole(): RoleContexteValeur {
  const contexte = useContext(RoleContexte)

  if (!contexte) {
    throw new Error("useRole doit être utilisé à l'intérieur de SessionProvider.")
  }

  return contexte
}
