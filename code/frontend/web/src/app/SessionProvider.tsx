/*
  Conservation de la session et projection du rôle courant.

  La session (compte, droits, jeton) est gardée dans le stockage de session du
  navigateur : un rechargement d'onglet ne déconnecte pas, mais la fermeture
  de l'onglet si. Le jeton est aussi confié au client HTTP (`lib/api/jeton`),
  qui l'ajoute à chaque requête.

  Transport du jeton : le serveur authentifie par l'en-tête
  « Authorization: Bearer » et n'utilise aucun cookie sur l'API (CORS sans
  « credentials »), ce qui écarte le cookie `httpOnly`. Le jeton reste donc
  lisible par le script de la page : la protection repose sur l'absence
  d'injection de script (React échappe tout texte affiché ; aucune insertion de
  HTML brut) et sur la durée limitée de la session, fixée par le serveur
  (8 h par défaut, réglable par l'administrateur).

  Session refusée : quand le serveur ne reconnaît plus le jeton (401), la
  session se ferme et l'écran de connexion l'explique.
*/

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  SessionContexte,
  type MotifFermeture,
  type SessionContexteValeur,
} from '@/app/session-context'
import { RoleContexte, estRoleWeb, type Role } from '@/app/role-context'
import { seDeconnecter } from '@/features/auth/api'
import type { DroitsSession } from '@/features/auth/calculs/droits-session'
import type { Session } from '@/features/auth/types/domaine'
import { definirJeton, jetonCourant, siSessionExpiree } from '@/lib/api/jeton'

const CLE_SESSION = 'chantiersync.session'

/** Rôle appliqué hors session : le plus restreint, pour ne rien ouvrir par défaut. */
const ROLE_SANS_SESSION: Role = 'acquereur'

/** Relit la session de l'onglet ; une forme ancienne ou abîmée est ignorée. */
function lireSessionMemorisee(): Session | null {
  try {
    const brut = window.sessionStorage.getItem(CLE_SESSION)
    if (!brut) {
      return null
    }
    const valeur = JSON.parse(brut) as Partial<Session>
    const complete =
      typeof valeur.jeton === 'string' &&
      Boolean(valeur.utilisateur?.identifiant) &&
      Array.isArray(valeur.ecrans) &&
      Array.isArray(valeur.permissions)
    return complete ? (valeur as Session) : null
  } catch {
    return null
  }
}

function memoriser(session: Session | null): void {
  try {
    if (session) {
      window.sessionStorage.setItem(CLE_SESSION, JSON.stringify(session))
    } else {
      window.sessionStorage.removeItem(CLE_SESSION)
    }
  } catch {
    // Stockage indisponible : la session vaut pour l'onglet en cours.
  }
}

/**
 * Session relue au chargement. Le jeton est confié au client HTTP tout de
 * suite : les composants enfants lancent leurs requêtes avant les effets du
 * parent.
 */
function sessionInitiale(): Session | null {
  const session = lireSessionMemorisee()
  definirJeton(session?.jeton ?? null)
  return session
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(sessionInitiale)
  const [motifFermeture, setMotifFermeture] = useState<MotifFermeture | null>(null)

  useEffect(() => {
    memoriser(session)
  }, [session])

  const ouvrirSession = useCallback((nouvelle: Session) => {
    definirJeton(nouvelle.jeton)
    setMotifFermeture(null)
    setSession(nouvelle)
  }, [])

  const fermerSession = useCallback(() => {
    const jeton = jetonCourant()
    definirJeton(null)
    setSession(null)
    // La déconnexion locale ne dépend pas de la réponse du serveur : on ne
    // laisse pas un réseau en panne retenir l'utilisateur dans l'application.
    if (jeton) {
      void seDeconnecter(jeton).catch(() => undefined)
    }
  }, [])

  const mettreAJourDroits = useCallback((droits: DroitsSession) => {
    setSession((actuelle) => (actuelle ? { ...actuelle, ...droits } : actuelle))
  }, [])

  // Le serveur ne reconnaît plus le jeton : fermeture locale, sans appel de
  // déconnexion (il serait refusé lui aussi).
  useEffect(() => {
    siSessionExpiree(() => {
      definirJeton(null)
      setSession(null)
      setMotifFermeture('expiree')
    })
    return () => siSessionExpiree(null)
  }, [])

  const valeurSession = useMemo<SessionContexteValeur>(
    () => ({
      session,
      connecte: session !== null,
      motifFermeture,
      ouvrirSession,
      fermerSession,
      mettreAJourDroits,
    }),
    [session, motifFermeture, ouvrirSession, fermerSession, mettreAJourDroits],
  )

  const valeurRole = useMemo(() => {
    const role = session?.utilisateur.role
    return { role: role && estRoleWeb(role) ? role : ROLE_SANS_SESSION }
  }, [session])

  return (
    <SessionContexte.Provider value={valeurSession}>
      <RoleContexte.Provider value={valeurRole}>{children}</RoleContexte.Provider>
    </SessionContexte.Provider>
  )
}
