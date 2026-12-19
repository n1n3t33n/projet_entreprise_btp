/*
  Capacités du module gammes, d'après les permissions d'API du compte.

  L'accès à l'écran est décidé par la matrice des droits. Ce fichier ne règle
  que les actions : « Définir les corps d'état » et « Publier une version de
  gamme » (EF-REF-05, EF-REF-09), accordés par le serveur au responsable
  technique. Le serveur distingue créer une version (`creer`), modifier ses
  étapes (`modifier`) et la publier ou l'archiver (`valider`) : l'écran ne
  propose l'édition qu'à qui détient les trois.
*/

import { toutesAccordees, type VerifierPermission } from '@/features/auth/calculs/droits-session'

export type CapacitesGammes = {
  /** Voir les corps d'état et les gammes. */
  peutConsulter: boolean
  /** Créer et modifier les gammes : versions, étapes-modèles, publication (EF-REF-05/09). */
  peutEditer: boolean
  /** Créer et modifier les corps d'état (EF-REF-05). */
  peutEditerCorpsEtat: boolean
}

export const PERMISSIONS_GAMMES = {
  consulter: ['api.gammes.lire', 'api.corps-etat.lire'],
  gammes: ['api.gammes.creer', 'api.gammes.modifier', 'api.gammes.valider'],
  corpsEtat: ['api.corps-etat.creer', 'api.corps-etat.modifier'],
} as const

export function capacitesGammes(peut: VerifierPermission): CapacitesGammes {
  return {
    peutConsulter: toutesAccordees(peut, PERMISSIONS_GAMMES.consulter),
    peutEditer: toutesAccordees(peut, PERMISSIONS_GAMMES.gammes),
    peutEditerCorpsEtat: toutesAccordees(peut, PERMISSIONS_GAMMES.corpsEtat),
  }
}
