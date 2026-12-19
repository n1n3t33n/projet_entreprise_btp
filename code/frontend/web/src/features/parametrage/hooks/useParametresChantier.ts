/*
  Paramètres du chantier choisi (EF-REF-07, I-35).

  Un paramètre appartient à un chantier. Le crochet charge la liste des
  chantiers, retient le chantier choisi (le premier par défaut) et charge ses
  paramètres. Les paramètres ne sont demandés qu'une fois la liste des
  chantiers connue, pour ne pas les charger deux fois. Si la liste des
  chantiers n'est pas lisible, le serveur prend le chantier unique du pilote.
*/

import { useState } from 'react'
import { listerParametres } from '@/features/parametrage/api'
import type { ParametreChantier } from '@/features/parametrage/types'
import { listerChantiers } from '@/features/referentiels/api'
import type { Chantier } from '@/features/referentiels/types'
import { useRequete, type EtatRequete } from '@/lib/hooks/useRequete'

const AUCUN_CHANTIER: Chantier[] = []
const AUCUN_PARAMETRE: ParametreChantier[] = []

export type ParametresDuChantier = {
  chantiers: Chantier[]
  /** Chantier dont les paramètres sont affichés ; `null` si inconnu. */
  idChantier: string | null
  choisirChantier: (id: string) => void
  parametresEtat: EtatRequete<ParametreChantier[]> & { recharger: () => void }
  /** Vrai tant que les chantiers ou les paramètres se chargent. */
  chargement: boolean
}

export function useParametresChantier(): ParametresDuChantier {
  const chantiersEtat = useRequete(listerChantiers, [])
  const [choisi, setChoisi] = useState<string | null>(null)

  const chantiers = chantiersEtat.donnees ?? AUCUN_CHANTIER
  const idChantier = choisi ?? chantiers[0]?.id ?? null
  const chantiersConnus = chantiersEtat.statut === 'succes' || chantiersEtat.statut === 'erreur'

  const parametresEtat = useRequete(
    () => (chantiersConnus ? listerParametres(idChantier) : Promise.resolve(AUCUN_PARAMETRE)),
    [chantiersConnus, idChantier],
  )

  const chargement =
    !chantiersConnus ||
    parametresEtat.statut === 'chargement' ||
    parametresEtat.statut === 'attente'

  return { chantiers, idChantier, choisirChantier: setChoisi, parametresEtat, chargement }
}
