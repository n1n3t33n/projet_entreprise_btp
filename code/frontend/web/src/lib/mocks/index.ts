/*
  Branchement de l'adaptateur de simulation.

  Appelé une fois au démarrage (`main.tsx`), piloté par `VITE_USE_MOCKS`. Quand
  les mocks sont actifs, l'adaptateur du client axios partagé est remplacé ;
  sinon, le client garde son transport réseau par défaut et parle à l'API Django
  réelle. Le basculement ne modifie aucun écran ni aucune fonction d'API.

  Règle de défaut : tant que le backend Django n'existe pas, la simulation doit
  fonctionner sans configuration. La variable est donc interprétée ainsi :
  - « true »  : simulation active (en développement comme en production) ;
  - « false » : simulation désactivée, le client cible l'API réelle ;
  - non définie : simulation active EN DÉVELOPPEMENT seulement. En production,
    l'absence de la variable laisse la simulation inactive, pour ne jamais
    livrer de données de démonstration par mégarde.
  Ce choix évite qu'un oubli de fichier `.env` fasse paraître l'application
  cassée en local, sans risque de fuite des données de démo dans une build.
*/

import type { CompteDemonstration } from '@/features/auth/presentation/demonstration'
import { http } from '@/lib/api/http'

/*
  Constante évaluée à la compilation (Vite remplace `import.meta.env`) : hors
  simulation, la branche qui charge les données de démonstration est éliminée
  et aucun de leurs fichiers n'entre dans la version de production.
*/
const VALEUR_MOCKS = import.meta.env.VITE_USE_MOCKS

/** Vrai si la simulation doit être branchée (voir la règle de défaut ci-dessus). */
export const MOCKS_ACTIFS: boolean =
  VALEUR_MOCKS === 'true' || (VALEUR_MOCKS !== 'false' && import.meta.env.DEV)

/** Même valeur, sous forme de fonction (appelants existants). */
export function mocksActifs(): boolean {
  return MOCKS_ACTIFS
}

/** Installe l'adaptateur de simulation sur le client partagé, si demandé. */
export async function installerMocks(): Promise<void> {
  if (!MOCKS_ACTIFS) {
    return
  }
  const { adaptateurMock } = await import('@/lib/mocks/adaptateur')
  http.defaults.adapter = adaptateurMock
}

/**
 * Comptes de démonstration de l'écran de connexion : vide hors simulation.
 * L'import différé reste ici, près de `MOCKS_ACTIFS`, pour que la compilation
 * l'élimine (et ne produise pas le fichier) quand la simulation est coupée.
 */
export async function comptesDemonstration(): Promise<CompteDemonstration[]> {
  if (!MOCKS_ACTIFS) {
    return []
  }
  const module = await import('@/lib/mocks/comptes-demonstration')
  return module.COMPTES_DEMONSTRATION
}
