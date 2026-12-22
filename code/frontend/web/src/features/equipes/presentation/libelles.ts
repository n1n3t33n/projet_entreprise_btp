/*
  Libellés d'affichage du module équipes : cycle et statut d'une fiche de
  route (MPD-5 `fiche_route.type_cycle`, `fiche_route.statut`).
*/

import type { TonStatut } from '@/components/ui'
import type { FicheRouteAffectation } from '@/features/equipes/types/domaine'
import { tr } from '@/i18n/tr'

export const LIBELLE_CYCLE: Record<FicheRouteAffectation['typeCycle'], string> = {
  jour: tr('Journalier'),
  semaine: tr('Hebdomadaire'),
  quinzaine: tr('Quinzaine'),
  logement: tr('Par logement'),
}

export const LIBELLE_STATUT_FICHE: Record<FicheRouteAffectation['statut'], string> = {
  ouverte: tr('Ouverte'),
  cloturee: tr('Clôturée'),
}

export const TON_STATUT_FICHE: Record<FicheRouteAffectation['statut'], TonStatut> = {
  ouverte: 'information',
  cloturee: 'succes',
}
