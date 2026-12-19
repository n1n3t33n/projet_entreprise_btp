/*
  Capacités du module référentiels — filtrage des actions d'écriture.

  L'accès à l'écran est décidé par la matrice des droits (écrans). Ce fichier
  ne règle que les actions, d'après les permissions d'API que le serveur
  accorde au compte (droits effectifs de la session) : un bouton n'apparaît
  que si le serveur acceptera l'action. Codes exigés par le serveur, et
  profils du cahier des charges :
  - structure (chantier, zones, logements), EF-REF-01 : ADM, RTC ;
  - magasins, EF-REF-02 : ADM, GST ;
  - catalogue d'articles, EF-REF-03 : GST, ADM.
  Le gestionnaire de stock n'ouvrant pas le poste de pilotage, le catalogue y
  est tenu par l'administrateur.
*/

import { toutesAccordees, type VerifierPermission } from '@/features/auth/calculs/droits-session'

export type CapacitesReferentiels = {
  /** Voir les référentiels (catalogue, magasins, structure). */
  peutConsulter: boolean
  /** Créer et modifier les articles du catalogue, et leur photo (EF-REF-03). */
  peutEditerCatalogue: boolean
  /** Créer et modifier les magasins (EF-REF-02). */
  peutEditerMagasins: boolean
  /** Modifier le chantier, créer et modifier zones et logements (EF-REF-01). */
  peutEditerStructure: boolean
}

/** Permissions exigées par le serveur pour chaque groupe d'actions. */
export const PERMISSIONS_REFERENTIELS = {
  consulter: ['api.articles.lire', 'api.magasins.lire', 'api.chantiers.lire'],
  catalogue: ['api.articles.creer', 'api.articles.modifier'],
  magasins: ['api.magasins.creer', 'api.magasins.modifier'],
  structure: [
    'api.chantiers.modifier',
    'api.zones.creer',
    'api.zones.modifier',
    'api.logements.creer',
    'api.logements.modifier',
  ],
} as const

export function capacitesReferentiels(peut: VerifierPermission): CapacitesReferentiels {
  return {
    peutConsulter: toutesAccordees(peut, PERMISSIONS_REFERENTIELS.consulter),
    peutEditerCatalogue: toutesAccordees(peut, PERMISSIONS_REFERENTIELS.catalogue),
    peutEditerMagasins: toutesAccordees(peut, PERMISSIONS_REFERENTIELS.magasins),
    peutEditerStructure: toutesAccordees(peut, PERMISSIONS_REFERENTIELS.structure),
  }
}
