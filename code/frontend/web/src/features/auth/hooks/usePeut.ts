/*
  Permissions du compte connecté, pour décider d'afficher une action.

  Les écrans ne l'appellent pas directement : chaque module traduit les
  permissions en capacités (`config/capacites`). Sans session, aucune
  permission n'est accordée.
*/

import { useMemo } from 'react'
import { useSession } from '@/app/session-context'
import {
  verificateurPermissions,
  type VerifierPermission,
} from '@/features/auth/calculs/droits-session'

const AUCUNE: readonly string[] = []

export function usePeut(): VerifierPermission {
  const permissions = useSession().session?.permissions ?? AUCUNE
  return useMemo(() => verificateurPermissions(permissions), [permissions])
}
