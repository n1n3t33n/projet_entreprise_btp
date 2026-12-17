/*
  Conduite du tutoriel : quand la visite s'ouvre, quelle étape est affichée,
  quel écran elle demande.

  Elle s'ouvre seule à la première connexion d'un compte, une fois les droits
  chargés (avant, on ne sait pas quels écrans montrer). Terminée ou passée, elle
  ne revient que sur demande, depuis le bouton d'aide.
*/

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDroits } from '@/app/droits-context'
import { useRole } from '@/app/role-context'
import { BulleVisite } from '@/features/tutoriel/components/BulleVisite'
import { PanneauAide } from '@/features/tutoriel/components/PanneauAide'
import { parcoursAccessible } from '@/features/tutoriel/config/parcours'
import { useProgression } from '@/features/tutoriel/hooks/useProgression'
import { cheminEmplacement } from '@/features/tutoriel/presentation/chemins'
import { TutorielContexte } from '@/features/tutoriel/tutoriel-context'

type TutorielProviderProps = {
  idUtilisateur: string
  children: ReactNode
}

export function TutorielProvider({ idUtilisateur, children }: TutorielProviderProps) {
  const { role } = useRole()
  const { chargement, erreur, ecranAutorise } = useDroits()
  const { progression, marquerVisiteVue, basculer } = useProgression(idUtilisateur)
  const naviguer = useNavigate()

  const [visiteDemandee, setVisiteDemandee] = useState(false)
  const [indice, setIndice] = useState(0)
  const [aideOuverte, setAideOuverte] = useState(false)

  const { etapes, missions } = useMemo(
    () => parcoursAccessible(role, (ecran) => ecranAutorise(ecran, role)),
    [role, ecranAutorise],
  )

  const droitsConnus = !chargement && !erreur
  const visiteOuverte = droitsConnus && (visiteDemandee || !progression.visiteVue)
  const etape = visiteOuverte ? etapes[indice] : undefined

  // Chaque étape se passe sur son écran : on l'ouvre avant de l'expliquer.
  const chemin = etape?.lieu ? cheminEmplacement(etape.lieu) : null
  useEffect(() => {
    if (chemin) {
      naviguer(chemin)
    }
  }, [chemin, naviguer])

  const quitterVisite = useCallback(() => {
    setVisiteDemandee(false)
    setIndice(0)
    marquerVisiteVue()
  }, [marquerVisiteVue])

  const avancer = () => {
    if (indice < etapes.length - 1) {
      setIndice(indice + 1)
      return
    }
    quitterVisite()
    setAideOuverte(true)
  }

  const revoirVisite = () => {
    setAideOuverte(false)
    setIndice(0)
    setVisiteDemandee(true)
  }

  const fermerAide = useCallback(() => setAideOuverte(false), [])
  const valeur = useMemo(() => ({ ouvrirAide: () => setAideOuverte(true) }), [])

  return (
    <TutorielContexte.Provider value={valeur}>
      {children}
      <PanneauAide
        ouvert={aideOuverte}
        onFermer={fermerAide}
        missions={missions}
        progression={progression}
        onBasculer={basculer}
        onRevoirVisite={revoirVisite}
      />
      {etape && (
        <BulleVisite
          etape={etape}
          indice={indice}
          total={etapes.length}
          onPrecedent={() => setIndice(Math.max(0, indice - 1))}
          onSuivant={avancer}
          onPasser={quitterVisite}
        />
      )}
    </TutorielContexte.Provider>
  )
}
