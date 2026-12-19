/*
  Droits d'accès aux écrans, partagés par la coquille.

  Deux sources, deux usages :
  - les écrans ouverts au compte connecté viennent de sa session (droits
    effectifs renvoyés par le serveur à la connexion) : le menu (`Sidebar`)
    et la garde de route (`EcranProtege`) n'ont rien à attendre ;
  - la matrice complète (tous les rôles) n'est chargée que pour un compte qui
    a le droit de la lire (`api.droits.lire`), pour l'écran d'administration.
  Après un enregistrement de la matrice, `recharger` relit les deux.
*/

import { createContext, useContext } from 'react'
import type { EntreeNavigation, IdEcran } from '@/config/navigation'
import type { EtatDroits } from '@/features/admin/types/domaine'

export type DroitsContexteValeur = {
  /** Vrai pendant le chargement de la matrice complète. */
  chargement: boolean
  /** Message d'erreur si le chargement de la matrice a échoué. */
  erreur: string | null
  /** Matrice complète, ou `null` pour un compte qui ne peut pas la lire. */
  etat: EtatDroits | null
  /** Écrans ouverts au compte connecté, dans l'ordre du menu. */
  ecransAutorises: () => EntreeNavigation[]
  /** Vrai si le compte connecté peut ouvrir cet écran. */
  ecranAutorise: (ecran: IdEcran) => boolean
  /** Premier écran ouvert au compte connecté, ou `null` si aucun. */
  cheminAccueil: () => string | null
  /** Relit la matrice et les droits de la session après un enregistrement. */
  recharger: () => void
}

export const DroitsContexte = createContext<DroitsContexteValeur | null>(null)

export function useDroits(): DroitsContexteValeur {
  const contexte = useContext(DroitsContexte)

  if (!contexte) {
    throw new Error("useDroits doit être utilisé à l'intérieur de DroitsProvider.")
  }

  return contexte
}
