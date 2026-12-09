/*
  Types partagés par les composants de graphiques.

  Un graphique ne reçoit que des données prêtes à dessiner : libellé affiché,
  valeur, couleur (une variable CSS de la charte, voir index.css). Aucun calcul
  métier n'est fait dans ces composants.
*/

/** Couleurs des graphiques, toujours des variables CSS qui suivent le thème. */
export const COULEURS_GRAPHE = {
  serie1: 'var(--graphe-serie-1)',
  serie2: 'var(--graphe-serie-2)',
  serie3: 'var(--graphe-serie-3)',
  bon: 'var(--graphe-bon)',
  attention: 'var(--graphe-attention)',
  serieux: 'var(--graphe-serieux)',
  critique: 'var(--graphe-critique)',
  neutre: 'var(--graphe-neutre)',
  grille: 'var(--graphe-grille)',
  surface: 'var(--color-surface)',
  texte: 'var(--color-texte)',
  texteSecondaire: 'var(--color-texte-secondaire)',
} as const

/** Élément de légende (et part d'un anneau) : identité jamais portée par la couleur seule. */
export type ElementLegende = {
  cle: string
  libelle: string
  couleur: string
  /** Valeur affichée à côté du libellé, déjà formatée. */
  valeur?: string
}

/** Part d'un anneau : un élément de légende avec sa valeur numérique. */
export type PartAnneau = ElementLegende & {
  nombre: number
}

/** Série d'une courbe, d'un radar ou de barres : une clé de donnée et son apparence. */
export type Serie = {
  cle: string
  libelle: string
  couleur: string
}

/** Vue tableau d'un graphique, pour qui ne lit pas le dessin (lecteur d'écran, impression). */
export type TableauDonnees = {
  entetes: string[]
  lignes: (string | number)[][]
}
