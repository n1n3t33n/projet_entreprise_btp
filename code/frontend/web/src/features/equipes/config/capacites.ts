/*
  Capacités du module équipes, tirées des permissions d'API de la session :
  un bouton n'apparaît que si le serveur acceptera l'action. Droits exigés par
  le serveur :
  - consulter les équipes et leurs membres : `api.equipes.lire` ;
  - composer (créer, renommer, désactiver une équipe ; ajouter un membre,
    nommer le chef, clore une appartenance) : `api.equipes.creer` et
    `api.equipes.modifier` — administrateur et chef de chantier (EF-REF-06,
    arbitrage du 2026-12-22) ;
  - affecter des étapes à un technicien : `api.fiches-route.creer` —
    responsable technique et chef de chantier (EF-AVA-02).
  L'accès à l'écran reste décidé par la matrice des droits (écrans) ; l'onglet
  Affectation exige en plus la lecture des fiches et de l'avancement
  (`config/sous-sections`).
*/

import { toutesAccordees, type VerifierPermission } from '@/features/auth/calculs/droits-session'

export type CapacitesEquipes = {
  /** Consulter les équipes et leurs membres. */
  peutConsulter: boolean
  /** Créer ou modifier une équipe et sa composition. */
  peutComposer: boolean
  /** Affecter des étapes à un membre (fiche de route). */
  peutAffecter: boolean
}

export const PERMISSIONS_EQUIPES = {
  consulter: ['api.equipes.lire'],
  composer: ['api.equipes.creer', 'api.equipes.modifier'],
  affecter: ['api.fiches-route.creer'],
} as const

export function capacitesEquipes(peut: VerifierPermission): CapacitesEquipes {
  return {
    peutConsulter: toutesAccordees(peut, PERMISSIONS_EQUIPES.consulter),
    peutComposer: toutesAccordees(peut, PERMISSIONS_EQUIPES.composer),
    peutAffecter: toutesAccordees(peut, PERMISSIONS_EQUIPES.affecter),
  }
}
