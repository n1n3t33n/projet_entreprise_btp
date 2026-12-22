/*
  Réglages de l'application pour la démonstration : mêmes clés, bornes et
  valeurs par défaut que les migrations `organisation 0007` et `0008` du
  serveur.
*/

import type { ReglageApplicationDto } from '@/features/admin/api/reglages-dto'

/** [clé, famille, valeur par défaut, minimum, maximum, unité, libellé, sans effet] */
type Ligne = [string, string, string, number | null, number | null, string | null, string, boolean]

const R = 'RAFRAICHISSEMENT'
const A = 'ALERTES'
const S = 'SESSIONS'
const C = 'CONSERVATION'
const O = 'ORGANISATION'

const LIGNES: Ligne[] = [
  ['compteur_notifications_s', R, '60', 15, 900, 's', 'Actualisation des notifications', false],
  [
    'synchro_auto_mobile_min',
    R,
    '15',
    5,
    240,
    'min',
    'Synchronisation automatique du mobile',
    false,
  ],
  ['escalade_active', A, 'false', null, null, null, 'Prévenir la direction sans réponse', false],
  [
    'escalade_apres_rappels',
    A,
    '3',
    1,
    10,
    'rappels',
    'Rappels avant de prévenir la direction',
    false,
  ],
  ['message_bref_s', A, '5', 2, 20, 's', "Durée d'affichage des messages brefs", false],
  ['rappel_immediate_h', A, '2', 1, 24, 'h', "Rappel d'une alerte immédiate", false],
  ['rappel_surveillance_h', A, '24', 1, 168, 'h', "Rappel d'une alerte à surveiller", false],
  ['rappel_urgente_h', A, '6', 1, 72, 'h', "Rappel d'une alerte urgente", false],
  ['session_web_h', S, '8', 1, 24, 'h', "Durée d'une session web", false],
  [
    'tentatives_connexion_min',
    S,
    '10',
    3,
    30,
    'par minute',
    'Tentatives de connexion par compte',
    false,
  ],
  ['verrou_mobile_j', S, '14', 2, 30, 'j', "Durée d'utilisation du mobile sans connexion", false],
  [
    'conservation_notifs_lues_j',
    C,
    '90',
    7,
    365,
    'j',
    'Conservation des notifications lues',
    false,
  ],
  ['lignes_par_page', C, '12', 5, 100, 'lignes', 'Lignes par page dans les listes', false],
  ['plusieurs_chefs_equipe', O, 'true', null, null, null, 'Plusieurs chefs par équipe', false],
]

/** Réglages transmis à tout compte connecté, comme le fait le serveur. */
const POUR_LES_APPLICATIONS = [
  'compteur_notifications_s',
  'synchro_auto_mobile_min',
  'message_bref_s',
  'verrou_mobile_j',
  'lignes_par_page',
]

const TYPE_INCORRECT = 'La valeur ne correspond pas au type choisi.'

let reglages: ReglageApplicationDto[] = LIGNES.map(
  ([cle, famille, defaut, min, max, unite, libelle, sansEffet]) => ({
    cle,
    famille,
    type_valeur: min === null ? 'BOOLEEN' : 'ENTIER',
    valeur: defaut,
    valeur_defaut: defaut,
    personnalise: false,
    valeur_min: min === null ? null : min.toFixed(3),
    valeur_max: max === null ? null : max.toFixed(3),
    unite,
    libelle,
    sans_effet: sansEffet,
  }),
)

export function listerReglagesMock(): ReglageApplicationDto[] {
  return reglages
}

/** Valeur en vigueur d'un réglage (règles de la simulation). */
export function valeurReglageMock(cle: string): string | undefined {
  return reglages.find((reglage) => reglage.cle === cle)?.valeur
}

export function valeursReglagesMock(): Record<string, string> {
  return Object.fromEntries(
    reglages
      .filter((reglage) => POUR_LES_APPLICATIONS.includes(reglage.cle))
      .map((reglage) => [reglage.cle, reglage.valeur]),
  )
}

/** Raison du refus, ou `null` si la valeur convient (mêmes règles que le serveur). */
export function refusReglage(reglage: ReglageApplicationDto, valeur: string | null): string | null {
  if (valeur === null) {
    return null
  }
  if (reglage.valeur_min === null || reglage.valeur_max === null) {
    return ['true', 'false'].includes(valeur) ? null : TYPE_INCORRECT
  }
  if (!/^\d+$/.test(valeur)) {
    return TYPE_INCORRECT
  }
  if (Number(valeur) < Number(reglage.valeur_min)) {
    return `La valeur minimale est ${Number(reglage.valeur_min)}.`
  }
  if (Number(valeur) > Number(reglage.valeur_max)) {
    return `La valeur maximale est ${Number(reglage.valeur_max)}.`
  }
  return null
}

export function definirReglageMock(
  cle: string,
  valeur: string | null,
): ReglageApplicationDto | undefined {
  reglages = reglages.map((reglage) =>
    reglage.cle === cle
      ? { ...reglage, valeur: valeur ?? reglage.valeur_defaut, personnalise: valeur !== null }
      : reglage,
  )
  return reglages.find((reglage) => reglage.cle === cle)
}
