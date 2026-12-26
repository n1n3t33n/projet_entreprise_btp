import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import '@fontsource/plus-jakarta-sans/400.css'
import '@fontsource/plus-jakarta-sans/500.css'
import '@fontsource/plus-jakarta-sans/600.css'
import '@fontsource/plus-jakarta-sans/700.css'
import { DEMO_HEBERGEE } from '@/config/demo'
import { http } from '@/lib/api/http'
import { demarrerMaintienEveil } from '@/lib/api/maintien-eveil'
import { installerMocks } from '@/lib/mocks'
import { router } from '@/routes'
import '@/index.css'

function afficher(): void {
  const rootElement = document.getElementById('root')

  if (!rootElement) {
    throw new Error("Élément racine introuvable : vérifier l'identifiant « root ».")
  }

  createRoot(rootElement).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )
}

// Branche l'adaptateur de simulation quand VITE_USE_MOCKS=true, avant tout
// rendu : les écrans reçoivent alors les données de démonstration. Hors
// simulation, rien n'est chargé et l'affichage est immédiat. Un échec de
// chargement reste signalé (promesse rejetée), l'application s'affiche quand même.
void installerMocks().finally(afficher)

// Site de démonstration : le serveur gratuit reste éveillé tant que le site est ouvert.
if (DEMO_HEBERGEE) {
  demarrerMaintienEveil(http)
}
