/*
  Garde de route : n'affiche un écran que si le compte connecté y a accès.

  L'autorisation vient des droits effectifs du compte, renvoyés par le serveur
  à la connexion (`app/droits-context`), jamais d'une liste écrite dans le
  code. Un accès direct par l'adresse ne peut donc pas contourner le menu
  (charte § 9.3 : « une action n'apparaît jamais pour un rôle qui n'y a pas
  droit ») ; le serveur, de son côté, refuse toute donnée hors des droits.
*/

import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useDroits } from '@/app/droits-context'
import { Card } from '@/components/ui'
import type { IdEcran } from '@/config/navigation'
import { tr } from '@/i18n/tr'

/** Message affiché à un compte auquel aucun écran n'est ouvert. */
function AucunAcces() {
  return (
    <Card titre={tr('Aucun écran accessible')}>
      <p className="text-sm text-texte-secondaire">
        {tr(
          "Aucun écran n'est ouvert à ce rôle. Un administrateur peut lui accorder des accès depuis la matrice des droits.",
        )}
      </p>
    </Card>
  )
}

export type EcranProtegeProps = {
  ecran: IdEcran
  children: ReactNode
}

export function EcranProtege({ ecran, children }: EcranProtegeProps) {
  const { ecranAutorise, cheminAccueil } = useDroits()

  if (ecranAutorise(ecran)) {
    return <>{children}</>
  }

  const accueil = cheminAccueil()
  // Aucun écran ouvert : rediriger bouclerait indéfiniment.
  return accueil ? <Navigate to={accueil} replace /> : <AucunAcces />
}

/** Redirection de la racine vers le premier écran ouvert au compte connecté. */
export function RedirectionAccueil() {
  const { cheminAccueil } = useDroits()
  const accueil = cheminAccueil()
  return accueil ? <Navigate to={accueil} replace /> : <AucunAcces />
}
