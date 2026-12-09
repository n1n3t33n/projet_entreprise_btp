/*
  Calculs du tableau de bord : répartitions « part d'un tout ».

  Fonctions pures, sans React ni appel réseau : les graphiques reçoivent des
  données déjà découpées et ne font que les dessiner. Chaque découpage est une
  partition (aucun élément compté deux fois), ce qui garantit qu'un anneau ou
  un camembert fait bien 100 %.
*/

import type { AvancementAgrege, StatutEtape, SyntheseStock } from '@/features/pilotage/types'

/** Une part d'un tout, identifiée par une clé stable (la couleur suit la clé). */
export type Part<C extends string = string> = {
  cle: C
  valeur: number
}

/** Les seuls comptes dont la répartition a besoin (agrégat ou somme de logements). */
export type ComptesEtapes = Pick<
  AvancementAgrege,
  'nombreEtapes' | 'nombreValidees' | 'nombreBloquees'
>

/**
 * Additionne les comptes d'étapes de plusieurs logements : donne la même base
 * que l'agrégat du chantier aux écrans qui n'ont que la liste des logements.
 */
export function sommeComptesEtapes(logements: readonly ComptesEtapes[]): ComptesEtapes {
  return logements.reduce<ComptesEtapes>(
    (somme, logement) => ({
      nombreEtapes: somme.nombreEtapes + logement.nombreEtapes,
      nombreValidees: somme.nombreValidees + logement.nombreValidees,
      nombreBloquees: somme.nombreBloquees + logement.nombreBloquees,
    }),
    { nombreEtapes: 0, nombreValidees: 0, nombreBloquees: 0 },
  )
}

/** Groupes d'étapes du cycle ET-1 qu'on peut compter sans recoupement. */
export type GroupeEtapes = 'validees' | 'aControler' | 'bloquees' | 'restantes'

/**
 * Répartition des étapes du chantier par état (ET-1).
 *
 * - validées : `nombreValidees` de l'agrégat chantier ;
 * - à contrôler : terminées déclarées à contrôle requis, en attente (synthèse) ;
 * - bloquées : `nombreBloquees` ;
 * - restantes : le reste, c'est-à-dire « à faire » et « en cours », que le
 *   serveur ne distingue pas dans ses agrégats.
 *
 * @param chantier agrégat du chantier (RG-A6)
 * @param nombreAControler étapes déclarées en attente de contrôle ; `null`
 *   quand le rôle n'y a pas accès : elles restent alors dans « restantes ».
 */
export function repartitionEtapes(
  chantier: ComptesEtapes,
  nombreAControler: number | null,
): Part<GroupeEtapes>[] {
  const aControler = Math.max(0, nombreAControler ?? 0)
  const restantes = Math.max(
    0,
    chantier.nombreEtapes - chantier.nombreValidees - chantier.nombreBloquees - aControler,
  )
  return [
    { cle: 'validees', valeur: chantier.nombreValidees },
    ...(nombreAControler === null ? [] : [{ cle: 'aControler' as const, valeur: aControler }]),
    { cle: 'bloquees', valeur: chantier.nombreBloquees },
    { cle: 'restantes', valeur: restantes },
  ]
}

/** Niveaux de stock sans recoupement, du plus grave au plus confortable. */
export type GroupeStock = 'negatif' | 'critique' | 'vigilance' | 'confortable'

/**
 * Répartition des articles suivis par niveau de stock (RG-S5).
 *
 * Côté serveur, `nombreCritique` compte aussi les stocks vides et négatifs
 * (niveaux « critique » et « vide ») : on retire donc les négatifs du critique
 * pour ne les compter qu'une fois.
 */
export function repartitionStock(synthese: SyntheseStock): Part<GroupeStock>[] {
  const negatif = Math.max(0, synthese.nombreNegatif)
  const critique = Math.max(0, synthese.nombreCritique - negatif)
  const vigilance = Math.max(0, synthese.nombreVigilance)
  const confortable = Math.max(
    0,
    synthese.nombreArticles - synthese.nombreCritique - synthese.nombreVigilance,
  )
  return [
    { cle: 'negatif', valeur: negatif },
    { cle: 'critique', valeur: critique },
    { cle: 'vigilance', valeur: vigilance },
    { cle: 'confortable', valeur: confortable },
  ]
}

/** Total des valeurs d'une répartition. */
export function totalParts(parts: readonly Part[]): number {
  return parts.reduce((somme, part) => somme + part.valeur, 0)
}

/**
 * Répartition d'une liste d'étapes par état, quand on dispose des étapes une
 * à une (logement de l'acquéreur) plutôt que d'un agrégat. Les étapes
 * terminées déclarées sont « à contrôler » ; « à faire » et « en cours »
 * restent groupées, comme dans `repartitionEtapes`, pour un même graphique.
 */
export function repartitionStatuts(statuts: readonly StatutEtape[]): Part<GroupeEtapes>[] {
  const compter = (...cherches: StatutEtape[]) =>
    statuts.filter((statut) => cherches.includes(statut)).length
  return [
    { cle: 'validees', valeur: compter('validee') },
    { cle: 'aControler', valeur: compter('terminee_declaree') },
    { cle: 'bloquees', valeur: compter('bloquee') },
    { cle: 'restantes', valeur: compter('a_faire', 'en_cours') },
  ]
}
