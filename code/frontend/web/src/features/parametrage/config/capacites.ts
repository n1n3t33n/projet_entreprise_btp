/*
  Capacités du module paramétrage, d'après les permissions d'API du compte.

  L'accès à l'écran est décidé par la matrice des droits. Ce fichier ne règle
  que les actions : « Paramétrer un chantier » (EF-REF-07) et « Définir les
  règles de validation » (EF-REF-08), accordés par le serveur à
  l'administrateur et au responsable technique.
*/

import { toutesAccordees, type VerifierPermission } from '@/features/auth/calculs/droits-session'

export type CapacitesParametrage = {
  peutConsulter: boolean
  /** Créer et modifier les paramètres de chantier (EF-REF-07). */
  peutEditer: boolean
  /** Créer et modifier les règles de validation (EF-REF-08). */
  peutEditerRegles: boolean
}

export const PERMISSIONS_PARAMETRAGE = {
  consulter: ['api.parametres.lire', 'api.regles.lire'],
  parametres: ['api.parametres.creer', 'api.parametres.modifier'],
  regles: ['api.regles.creer', 'api.regles.modifier'],
} as const

export function capacitesParametrage(peut: VerifierPermission): CapacitesParametrage {
  return {
    peutConsulter: toutesAccordees(peut, PERMISSIONS_PARAMETRAGE.consulter),
    peutEditer: toutesAccordees(peut, PERMISSIONS_PARAMETRAGE.parametres),
    peutEditerRegles: toutesAccordees(peut, PERMISSIONS_PARAMETRAGE.regles),
  }
}
