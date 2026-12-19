/*
  Mise à disposition des droits d'accès (voir `droits-context`).

  Le menu et la garde de route lisent les écrans de la session : ils sont
  connus dès la connexion. La matrice complète n'est demandée qu'au serveur
  par un compte autorisé à la lire ; pour les autres, `etat` reste `null`.
*/

import { useCallback, useMemo, type ReactNode } from 'react'
import { DroitsContexte, type DroitsContexteValeur } from '@/app/droits-context'
import { useSession } from '@/app/session-context'
import { ECRANS, type EntreeNavigation, type IdEcran } from '@/config/navigation'
import { chargerDroits } from '@/features/admin/api'
import { lireMesDroits } from '@/features/auth/api'
import { PERMISSION_LIRE_DROITS } from '@/features/auth/calculs/droits-session'
import { useRequete } from '@/lib/hooks/useRequete'

export function DroitsProvider({ children }: { children: ReactNode }) {
  const { session, mettreAJourDroits } = useSession()
  const idUtilisateur = session?.utilisateur.id ?? null
  const peutLireMatrice = session?.permissions.includes(PERMISSION_LIRE_DROITS) ?? false

  const etatRequete = useRequete(
    () => (peutLireMatrice ? chargerDroits() : Promise.resolve(null)),
    [idUtilisateur, peutLireMatrice],
  )

  const ecrans = session?.ecrans
  const ouverts = useMemo(() => new Set<IdEcran>(ecrans ?? []), [ecrans])

  const ecransAutorises = useCallback(
    (): EntreeNavigation[] => ECRANS.filter((ecran) => ouverts.has(ecran.id)),
    [ouverts],
  )

  const ecranAutorise = useCallback((ecran: IdEcran): boolean => ouverts.has(ecran), [ouverts])

  const cheminAccueil = useCallback(
    (): string | null => ecransAutorises()[0]?.chemin ?? null,
    [ecransAutorises],
  )

  const rechargerMatrice = etatRequete.recharger
  const recharger = useCallback(() => {
    rechargerMatrice()
    // Les droits du compte connecté peuvent avoir changé avec la matrice. En
    // cas d'échec, le menu garde l'état précédent jusqu'à la reconnexion ;
    // le serveur, lui, applique déjà les nouveaux droits à chaque requête.
    void lireMesDroits()
      .then(mettreAJourDroits)
      .catch(() => undefined)
  }, [rechargerMatrice, mettreAJourDroits])

  const enCours = etatRequete.statut === 'attente' || etatRequete.statut === 'chargement'

  const valeur = useMemo<DroitsContexteValeur>(
    () => ({
      chargement: peutLireMatrice && enCours,
      erreur: etatRequete.statut === 'erreur' ? etatRequete.erreur : null,
      etat: etatRequete.donnees,
      ecransAutorises,
      ecranAutorise,
      cheminAccueil,
      recharger,
    }),
    [
      peutLireMatrice,
      enCours,
      etatRequete.statut,
      etatRequete.erreur,
      etatRequete.donnees,
      ecransAutorises,
      ecranAutorise,
      cheminAccueil,
      recharger,
    ],
  )

  return <DroitsContexte.Provider value={valeur}>{children}</DroitsContexte.Provider>
}
