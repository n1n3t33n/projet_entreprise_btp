/*
  Règles du tableau d'administration (arbitrage du 2026-12-20) : l'accueil de
  l'administrateur résume les ACCÈS, jamais les données métier (cahier § 5.1,
  matrice 5.2) — comptes, appareils, connexions, actions d'administration.

  Fonctions pures, testées seules ; l'écran ne fait qu'afficher leur résultat.
*/

import type { RoleCompte } from '@/app/role-context'
import { fraicheurSynchro } from '@/features/admin/presentation/appareils-libelles'
import type { Appareil } from '@/features/admin/types/appareils'
import type { EntreeAudit } from '@/features/admin/types/audit'
import type { Utilisateur } from '@/features/auth/types/domaine'

/**
 * Permissions qui alimentent le tableau d'administration : il suffit d'en
 * détenir une pour qu'il remplace, à l'écran « Tableau de bord », le tableau
 * métier refusé à l'administrateur (cahier § 5.1, matrice 5.2).
 */
export const PERMISSIONS_TABLEAU_ADMINISTRATION = [
  'api.comptes.lire',
  'api.appareils.lire',
  'api.audit.lire',
  'api.usage.lire',
] as const

export function voitTableauAdministration(peut: (code: string) => boolean): boolean {
  return PERMISSIONS_TABLEAU_ADMINISTRATION.some((code) => peut(code))
}

/** Fenêtre de lecture des connexions, en jours. */
export const JOURS_CONNEXIONS = 7

const MS_PAR_JOUR = 86_400_000

export type SyntheseComptes = {
  total: number
  actifs: number
  inactifs: number
  /**
   * Comptes par rôle, du plus au moins nombreux (ordre d'origine à égalité) ;
   * `role: null` regroupe les membres d'équipe sans accès.
   */
  parRole: { role: RoleCompte | null; nombre: number }[]
}

export function syntheseComptes(
  comptes: readonly Pick<Utilisateur, 'statut' | 'role'>[],
): SyntheseComptes {
  const actifs = comptes.filter((compte) => compte.statut === 'actif').length
  const parRole = new Map<RoleCompte | null, number>()
  for (const compte of comptes) {
    parRole.set(compte.role, (parRole.get(compte.role) ?? 0) + 1)
  }
  return {
    total: comptes.length,
    actifs,
    inactifs: comptes.length - actifs,
    parRole: [...parRole.entries()]
      .map(([role, nombre]) => ({ role, nombre }))
      .sort((a, b) => b.nombre - a.nombre),
  }
}

type AppareilResume = Pick<Appareil, 'id' | 'statut' | 'derniereSynchronisation'>

export type SyntheseAppareils<T extends AppareilResume> = {
  actifs: number
  revoques: number
  /**
   * Appareils actifs sans synchronisation depuis plus de 24 h, ou jamais
   * synchronisés (RG-Y7) : le plus ancien d'abord, « jamais » en tête.
   */
  aRelancer: T[]
}

export function syntheseAppareils<T extends AppareilResume>(
  appareils: readonly T[],
  reference: Date,
): SyntheseAppareils<T> {
  const actifs = appareils.filter((appareil) => appareil.statut === 'actif')
  const aRelancer = actifs
    .filter(
      (appareil) => fraicheurSynchro(appareil.derniereSynchronisation, reference) !== 'a_jour',
    )
    .sort((a, b) =>
      (a.derniereSynchronisation ?? '').localeCompare(b.derniereSynchronisation ?? ''),
    )
  return {
    actifs: actifs.length,
    revoques: appareils.filter((appareil) => appareil.statut === 'revoque').length,
    aRelancer,
  }
}

export type SyntheseConnexions = { connexions: number; echecs: number }

/** Connexions et échecs de connexion des `jours` derniers jours (journal d'audit, RG-D9). */
export function syntheseConnexions(
  entrees: readonly Pick<EntreeAudit, 'action' | 'horodatage'>[],
  reference: Date,
  jours: number = JOURS_CONNEXIONS,
): SyntheseConnexions {
  const depuis = reference.getTime() - jours * MS_PAR_JOUR
  const recentes = entrees.filter((entree) => Date.parse(entree.horodatage) >= depuis)
  return {
    connexions: recentes.filter((entree) => entree.action === 'connexion').length,
    echecs: recentes.filter((entree) => entree.action === 'echec_connexion').length,
  }
}
