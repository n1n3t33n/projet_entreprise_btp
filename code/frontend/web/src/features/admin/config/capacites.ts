/*
  Capacités du module administration.

  L'ACCÈS à l'écran est décidé par la matrice des droits, comme pour tout autre
  écran. Les ACTIONS dépendent des permissions d'API du compte, servies par le
  serveur, que seul le rôle système (CL-1 `Role.systeme : boolean`) détient à
  l'amorçage. Sans cette réserve, un rôle à qui l'on ouvrirait l'écran
  d'administration pourrait s'accorder lui-même n'importe quel droit : la
  matrice ne protégerait plus rien.

  Conséquence volontaire : un autre rôle peut recevoir l'accès à l'écran pour
  CONSULTER la matrice, sans pouvoir la modifier.
*/

import type { Role } from '@/app/role-context'
import { toutesAccordees, type VerifierPermission } from '@/features/auth/calculs/droits-session'

/** Rôle système du poste de pilotage, dont l'accès à l'administration est verrouillé. */
const ROLE_SYSTEME: Role = 'administrateur'

export type CapacitesAdmin = {
  /** Modifier la matrice des droits et les comptes. */
  peutModifierDroits: boolean
  /** Révoquer un appareil (EF-AUT-06). */
  peutRevoquerAppareil: boolean
  /** Changer les réglages de l'application : ils valent pour tous. */
  peutRegler: boolean
  /** Importer des référentiels en CSV (EF-ADM-02) : un import écrit en masse. */
  peutImporter: boolean
}

/**
 * Permissions exigées par le serveur. À l'amorçage, seul le rôle système les
 * reçoit (migration identité 0004) ; l'écran de la matrice, qui ne gère que
 * les écrans, ne peut pas les accorder à un autre rôle.
 */
export const PERMISSIONS_ADMIN = {
  droits: ['api.droits.modifier', 'api.comptes.creer', 'api.comptes.modifier'],
  appareils: ['api.appareils.modifier'],
  reglages: ['api.reglages.modifier'],
  import: ['api.import.creer'],
} as const

export function capacitesAdmin(peut: VerifierPermission): CapacitesAdmin {
  return {
    peutModifierDroits: toutesAccordees(peut, PERMISSIONS_ADMIN.droits),
    peutRevoquerAppareil: toutesAccordees(peut, PERMISSIONS_ADMIN.appareils),
    peutRegler: toutesAccordees(peut, PERMISSIONS_ADMIN.reglages),
    peutImporter: toutesAccordees(peut, PERMISSIONS_ADMIN.import),
  }
}

/**
 * Écran dont l'accès ne peut jamais être retiré au rôle système.
 *
 * Garde-fou contre l'auto-exclusion : décocher cette case priverait
 * définitivement l'application de tout moyen de modifier les droits.
 */
export const ECRAN_VERROUILLE = 'administration'
export const ROLE_VERROUILLE: Role = ROLE_SYSTEME
