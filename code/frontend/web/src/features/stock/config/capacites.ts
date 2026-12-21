/*
  Capacités du module stock — filtrage des actions d'écriture.

  L'accès à l'écran est décidé par la matrice des droits (écrans). Ce fichier
  ne règle que les actions, d'après les permissions d'API que le serveur
  accorde au compte (droits effectifs de la session) : un bouton n'apparaît
  que si le serveur acceptera l'action. Profils du cahier des charges (§ 8.3) :
  - saisir réception, sortie, retour, perte (EF-STK-01 à 03) : MAG, GST ;
  - définir les seuils (EF-STK-06) : GST ;
  - valider ou refuser une sortie (EF-STK-09) : CCH, RTC, GST ;
  - annuler par contre-mouvement (EF-STK-11) : MAG, GST ;
  - valider les écarts d'inventaire et ajuster (matrice 5.2) : RTC, GST.
  Le comptage lui-même se fait sur le terrain (mobile, MAG et GST).
  Sur le poste de pilotage, le responsable technique valide donc les sorties
  sans les saisir ; la direction consulte.

  Le contrôle « auteur ≠ validateur » (RG-D11) s'ajoute à ces capacités
  mouvement par mouvement (`calculs/decisions.ts`) : il ne dépend pas des
  droits mais de l'auteur.
*/

import { toutesAccordees, type VerifierPermission } from '@/features/auth/calculs/droits-session'

export type CapacitesStock = {
  /** Voir le stock, les fiches, l'historique et les alertes. */
  peutConsulter: boolean
  /** Saisir une entrée ou une sortie. */
  peutSaisir: boolean
  /** Valider ou refuser une sortie soumise à validation. */
  peutValider: boolean
  /** Définir les seuils minimal et critique (EF-STK-06). */
  peutDefinirSeuils: boolean
  /** Annuler un mouvement par contre-mouvement (EF-STK-11). */
  peutAnnuler: boolean
  /** Valider les écarts d'inventaire (matrice 5.2 : RTC, GST). */
  peutValiderEcarts: boolean
}

/** Permissions exigées par le serveur pour chaque groupe d'actions. */
export const PERMISSIONS_STOCK = {
  consulter: ['api.stock.lire', 'api.mouvements.lire'],
  saisir: ['api.mouvements.creer'],
  valider: ['api.mouvements.valider'],
  seuils: ['api.seuils.modifier'],
  annuler: ['api.annulations.creer'],
  ecarts: ['api.inventaires.lire', 'api.inventaires.valider'],
} as const

export function capacitesStock(peut: VerifierPermission): CapacitesStock {
  return {
    peutConsulter: toutesAccordees(peut, PERMISSIONS_STOCK.consulter),
    peutSaisir: toutesAccordees(peut, PERMISSIONS_STOCK.saisir),
    peutValider: toutesAccordees(peut, PERMISSIONS_STOCK.valider),
    peutDefinirSeuils: toutesAccordees(peut, PERMISSIONS_STOCK.seuils),
    peutAnnuler: toutesAccordees(peut, PERMISSIONS_STOCK.annuler),
    peutValiderEcarts: toutesAccordees(peut, PERMISSIONS_STOCK.ecarts),
  }
}

/** Vrai si le compte n'a aucune action d'écriture : l'écran passe en lecture seule. */
export function estLectureSeule(capacites: CapacitesStock): boolean {
  return (
    !capacites.peutSaisir &&
    !capacites.peutValider &&
    !capacites.peutDefinirSeuils &&
    !capacites.peutAnnuler &&
    !capacites.peutValiderEcarts
  )
}
