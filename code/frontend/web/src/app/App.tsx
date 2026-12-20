/*
  Coquille du poste de pilotage, réservée aux sessions ouvertes.

  Sans session, toute adresse renvoie vers l'écran de connexion : la coquille
  n'est jamais rendue, donc aucun appel de données n'est émis pour un visiteur
  non connecté. Les droits ne sont chargés qu'ensuite, pour le compte connecté.
*/

import { useCallback, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { DroitsProvider } from '@/app/DroitsProvider'
import { PanneauMenu, Sidebar } from '@/app/Sidebar'
import { TopBar } from '@/app/TopBar'
import { useSession } from '@/app/session-context'
import { TutorielProvider } from '@/features/tutoriel'

export function App() {
  const { session } = useSession()
  const [menuOuvert, setMenuOuvert] = useState(false)
  const fermerMenu = useCallback(() => setMenuOuvert(false), [])

  if (!session) {
    return <Navigate to="/connexion" replace />
  }

  return (
    <DroitsProvider>
      <TutorielProvider key={session.utilisateur.id} idUtilisateur={session.utilisateur.id}>
        <div className="flex h-dvh overflow-hidden bg-fond">
          <Sidebar />
          <PanneauMenu ouvert={menuOuvert} onFermer={fermerMenu} />
          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar menuOuvert={menuOuvert} onOuvrirMenu={() => setMenuOuvert(true)} />
            {/* `relative` : la zone centrale contient ses éléments positionnés
                (légendes masquées des tableaux, bulles des graphiques) ; sans
                cela ils se placent par rapport à la page, l'allongent et
                ajoutent une seconde barre de défilement. */}
            <main
              data-visite="contenu"
              className="relative flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6"
            >
              <Outlet />
            </main>
          </div>
        </div>
      </TutorielProvider>
    </DroitsProvider>
  )
}
