/*
  Capacités du module avancement — filtrage des actions d'écriture.

  L'accès à l'écran est décidé par la matrice des droits (écrans). Ce fichier
  ne règle que les actions, d'après les permissions d'API que le serveur
  accorde au compte (droits effectifs de la session) : un bouton n'apparaît
  que si le serveur acceptera l'action. Droits exigés par le serveur
  (`domaines/avancement/api/vues.py`) :
  - consulter le suivi, les étapes, l'historique : `api.avancement.lire` ;
  - valider ou rejeter une étape à contrôle (EF-AVA-06) : `api.etapes.valider` ;
  - déclarer une étape bloquée (EF-AVA-05) : `api.etapes.modifier`.
  Sur le poste de pilotage, le responsable technique valide et déclare ; la
  direction et le commercial consultent ; l'administrateur n'y a pas accès
  (matrice 5.2).

  Le contrôle « auteur ≠ validateur » (RG-D11) s'ajoute à ces capacités étape
  par étape, à partir du compte connecté : le serveur le refuse aussi (403).
*/

import { toutesAccordees, type VerifierPermission } from '@/features/auth/calculs/droits-session'

export type CapacitesAvancement = {
  /** Consulter le suivi, les étapes, l'historique. */
  peutConsulter: boolean
  /** Valider ou rejeter une étape à contrôle (EF-AVA-06). */
  peutValider: boolean
  /** Déclarer une étape bloquée (EF-AVA-05). */
  peutDeclarerBlocage: boolean
}

/** Permissions exigées par le serveur pour chaque groupe d'actions. */
export const PERMISSIONS_AVANCEMENT = {
  consulter: ['api.avancement.lire'],
  valider: ['api.etapes.valider'],
  bloquer: ['api.etapes.modifier'],
} as const

export function capacitesAvancement(peut: VerifierPermission): CapacitesAvancement {
  return {
    peutConsulter: toutesAccordees(peut, PERMISSIONS_AVANCEMENT.consulter),
    peutValider: toutesAccordees(peut, PERMISSIONS_AVANCEMENT.valider),
    peutDeclarerBlocage: toutesAccordees(peut, PERMISSIONS_AVANCEMENT.bloquer),
  }
}

export function estLectureSeuleAvancement(capacites: CapacitesAvancement): boolean {
  return !capacites.peutValider && !capacites.peutDeclarerBlocage
}
