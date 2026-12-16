/*
  Racine de l'application.

  Elle porte ce qui vaut avant toute connexion : la session et les messages
  éphémères. L'écran de connexion et la coquille applicative sont ses deux
  enfants, de sorte que la page de connexion dispose elle aussi du contexte de
  session et des notifications.
*/

import { Outlet } from 'react-router-dom'
import { PreferencesProvider } from '@/app/PreferencesProvider'
import { useReglages } from '@/app/reglages-context'
import { ReglagesProvider } from '@/app/ReglagesProvider'
import { SessionProvider } from '@/app/SessionProvider'
import { ToastProvider } from '@/components/ui'

/** Écrans et messages brefs, dont la durée suit le réglage de l'administrateur. */
function EcransAvecMessages() {
  const { dureeToastMs } = useReglages()
  return (
    <ToastProvider dureeParDefautMs={dureeToastMs}>
      <Outlet />
    </ToastProvider>
  )
}

export function Racine() {
  return (
    <PreferencesProvider>
      <SessionProvider>
        <ReglagesProvider>
          <EcransAvecMessages />
        </ReglagesProvider>
      </SessionProvider>
    </PreferencesProvider>
  )
}
