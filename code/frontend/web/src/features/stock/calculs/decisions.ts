/*
  Règles métier des décisions sur un mouvement : valider ou refuser une
  sortie, annuler par contre-mouvement. Fonctions pures, testées ; les écrans
  les appellent et n'en recopient aucune.

  Elles reprennent les contrôles du serveur (domaines/stock/services) pour
  ne pas proposer un bouton qu'il refusera. Le serveur reste juge : son
  message s'affiche s'il refuse malgré tout.
*/

import type { MouvementStock } from '@/features/stock/types'

/**
 * Ce que l'utilisateur peut faire d'une sortie de la liste « à valider » :
 * - `possible` : il peut accepter ou refuser ;
 * - `auteur` : il l'a saisie, une autre personne doit décider (RG-D11) ;
 * - `deja_decidee` : elle n'attend plus de décision.
 */
export type EtatDecision = 'possible' | 'auteur' | 'deja_decidee'

const STATUTS_EN_ATTENTE: ReadonlySet<MouvementStock['statutValidation']> = new Set([
  'a_valider',
  'en_alerte',
])

export function etatDecision(mouvement: MouvementStock, idUtilisateur: string): EtatDecision {
  if (!STATUTS_EN_ATTENTE.has(mouvement.statutValidation)) {
    return 'deja_decidee'
  }
  return mouvement.idAuteur === idUtilisateur ? 'auteur' : 'possible'
}

/**
 * Un mouvement s'annule une seule fois, et un contre-mouvement ne s'annule
 * pas lui-même (RG-S8, services/annulation.py).
 */
export function estAnnulable(mouvement: MouvementStock): boolean {
  return mouvement.uuidMouvementAnnule === null && mouvement.statutValidation !== 'annule'
}

/**
 * Le motif est-il manquant ? Il est exigé pour un refus (ET-2 « rejeté
 * (motif) ») et pour une annulation (EF-STK-11) ; un motif fait d'espaces ne
 * compte pas.
 */
export function motifManquant(motif: string, exige: boolean): boolean {
  return exige && motif.trim() === ''
}
