/*
  Chargement des réglages de l'application, une fois la session ouverte.

  Un échec n'empêche jamais de travailler : les valeurs de repli s'appliquent.
*/

import { useMemo, type ReactNode } from 'react'
import { ReglagesContexte, type ReglagesContexteValeur } from '@/app/reglages-context'
import { useSession } from '@/app/session-context'
import { REGLAGES_PAR_DEFAUT } from '@/config/reglages'
import { chargerValeursReglages } from '@/features/admin/api/reglages'
import { useRequete } from '@/lib/hooks/useRequete'

export function ReglagesProvider({ children }: { children: ReactNode }) {
  const { connecte } = useSession()
  const { donnees, recharger } = useRequete(
    () => (connecte ? chargerValeursReglages() : Promise.resolve(REGLAGES_PAR_DEFAUT)),
    [connecte],
  )

  const valeur = useMemo<ReglagesContexteValeur>(
    () => ({ ...(donnees ?? REGLAGES_PAR_DEFAUT), rechargerReglages: recharger }),
    [donnees, recharger],
  )

  return <ReglagesContexte.Provider value={valeur}>{children}</ReglagesContexte.Provider>
}
