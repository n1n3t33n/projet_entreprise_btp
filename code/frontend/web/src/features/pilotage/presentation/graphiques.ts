/*
  Libellés et couleurs des graphiques du tableau de bord.

  Couleur et libellé suivent toujours la même clé (« bloquées » est toujours
  rouge et toujours nommé), quel que soit le rôle ou le filtre : un lecteur qui
  a appris une couleur ne se fait jamais tromper par un autre écran.
  - États et niveaux = couleurs de statut (bon, attention, sérieux, critique).
  - Séries « validé / déclaré » et ensembles du Venn = couleurs de série.
*/

import { COULEURS_GRAPHE } from '@/components/graphiques'
import type { GroupeEtapes, GroupeStock } from '@/features/pilotage/calculs/repartitions'
import type { EnsembleLogements } from '@/features/pilotage/calculs/venn'
import { tr } from '@/i18n/tr'
import { lienAvancement } from '@/features/avancement/calculs/selection'

type Apparence = { libelle: string; couleur: string }

export const APPARENCE_GROUPE_ETAPES: Record<GroupeEtapes, Apparence> = {
  validees: { libelle: tr('Validées'), couleur: COULEURS_GRAPHE.bon },
  aControler: { libelle: tr('À contrôler'), couleur: COULEURS_GRAPHE.attention },
  bloquees: { libelle: tr('Bloquées'), couleur: COULEURS_GRAPHE.critique },
  restantes: { libelle: tr('À faire ou en cours'), couleur: COULEURS_GRAPHE.neutre },
}

export const APPARENCE_GROUPE_STOCK: Record<GroupeStock, Apparence> = {
  negatif: { libelle: tr('Négatif à corriger'), couleur: COULEURS_GRAPHE.critique },
  critique: { libelle: tr('Critique'), couleur: COULEURS_GRAPHE.serieux },
  vigilance: { libelle: tr('Sous le seuil d’alerte'), couleur: COULEURS_GRAPHE.attention },
  confortable: { libelle: tr('Confortable'), couleur: COULEURS_GRAPHE.bon },
}

export const APPARENCE_ENSEMBLE: Record<EnsembleLogements, Apparence> = {
  enRetard: { libelle: tr('En retard'), couleur: COULEURS_GRAPHE.serie2 },
  bloques: { libelle: tr('Bloqués'), couleur: COULEURS_GRAPHE.serie3 },
  // Pas « À contrôler » : ce n'est pas le même compte que le palier du parcours
  // (étapes en attente de contrôle) mais un écart en pourcentage par logement.
  aControler: { libelle: tr('Déclaré non validé'), couleur: COULEURS_GRAPHE.serie1 },
}

/** Séries « validé / déclaré », dans l'ordre de dessin (déclaré derrière). */
export const SERIES_AVANCEMENT = [
  { cle: 'declare', libelle: tr('Déclaré'), couleur: COULEURS_GRAPHE.serie2 },
  { cle: 'valide', libelle: tr('Validé'), couleur: COULEURS_GRAPHE.serie1 },
]

/** Séries de la courbe cumulée, dans l'ordre de dessin. */
export const SERIES_CUMUL = [
  { cle: 'declarees', libelle: tr('Fins déclarées'), couleur: COULEURS_GRAPHE.serie2 },
  { cle: 'validees', libelle: tr('Étapes validées'), couleur: COULEURS_GRAPHE.serie1 },
]

/**
 * Vue filtrée ouverte par chaque palier du parcours des étapes : les étapes
 * à contrôler mènent à la file de validation, les bloquées aux logements
 * concernés, les autres au suivi par logement.
 */
export const LIENS_PARCOURS_ETAPES: Record<GroupeEtapes, string> = {
  restantes: lienAvancement(),
  aControler: lienAvancement({ vue: 'a-valider' }),
  validees: lienAvancement(),
  bloquees: lienAvancement({ logements: 'bloques' }),
}
