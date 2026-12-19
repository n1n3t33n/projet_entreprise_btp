/*
  Sous-section ouverte d'un écran, lue dans l'adresse et changée par elle.

  Changer d'onglet change l'adresse (`/referentiels/magasins`) : la
  sous-section se partage, survit au rechargement, et « Précédent » ramène à
  la précédente. Les paramètres de filtre (`?niveau=…`) sont propres à une
  sous-section : ils ne la suivent pas quand on en change.
*/

import { useLocation, useNavigate } from 'react-router-dom'
import type { Onglet } from '@/components/ui'
import type { IdEcran } from '@/config/navigation'
import { usePeut } from '@/features/auth/hooks/usePeut'
import {
  cheminSousSection,
  decouperChemin,
  sousSectionActive,
  sousSectionsDe,
} from '@/config/sous-sections'

export type EtatSousSection = {
  /** Identifiant de la sous-section ouverte ('' si l'écran n'en a pas). */
  actif: string
  /** Ouvre une autre sous-section (nouvelle entrée d'historique). */
  changer: (id: string) => void
  /** Onglets prêts pour le composant `Tabs`. */
  onglets: Onglet[]
}

export function useSousSection(ecran: IdEcran): EtatSousSection {
  const { pathname } = useLocation()
  const naviguer = useNavigate()
  const peut = usePeut()
  const active = sousSectionActive(ecran, decouperChemin(pathname).segment, peut)

  return {
    actif: active?.id ?? '',
    changer: (id) => naviguer(cheminSousSection(ecran, id)),
    onglets: sousSectionsDe(ecran, peut).map(({ id, libelle, icone }) => ({ id, libelle, icone })),
  }
}
