/*
  Placement de la bulle de la visite autour de la zone éclairée.

  Calcul pur, sans accès au document : il se teste avec de simples nombres.
*/

export type Rectangle = { x: number; y: number; largeur: number; hauteur: number }
export type Taille = { largeur: number; hauteur: number }
export type Position = { x: number; y: number }

/** Espace entre la zone éclairée et la bulle, et marge au bord de la fenêtre. */
const ECART = 14
const MARGE = 16

function borner(valeur: number, min: number, max: number): number {
  return Math.max(min, Math.min(valeur, Math.max(min, max)))
}

/** Partie visible d'une zone : un tableau peut dépasser de la fenêtre. */
export function partieVisible(zone: Rectangle, fenetre: Taille): Rectangle {
  const x = Math.max(0, zone.x)
  const y = Math.max(0, zone.y)
  return {
    x,
    y,
    largeur: Math.max(0, Math.min(fenetre.largeur, zone.x + zone.largeur) - x),
    hauteur: Math.max(0, Math.min(fenetre.hauteur, zone.y + zone.hauteur) - y),
  }
}

/**
 * Position de la bulle : dessous, dessus, à droite, à gauche — le premier côté
 * où elle tient en entier. Sans zone, au centre. Si aucun côté ne convient
 * (zone presque aussi grande que la fenêtre), en bas à droite par-dessus.
 */
export function placerBulle(zone: Rectangle | null, bulle: Taille, fenetre: Taille): Position {
  const xMax = fenetre.largeur - bulle.largeur - MARGE
  const yMax = fenetre.hauteur - bulle.hauteur - MARGE

  if (!zone) {
    return {
      x: borner((fenetre.largeur - bulle.largeur) / 2, MARGE, xMax),
      y: borner((fenetre.hauteur - bulle.hauteur) / 2, MARGE, yMax),
    }
  }

  const xAligne = borner(zone.x + (zone.largeur - bulle.largeur) / 2, MARGE, xMax)
  const yAligne = borner(zone.y, MARGE, yMax)
  const dessous = zone.y + zone.hauteur + ECART
  const dessus = zone.y - bulle.hauteur - ECART
  const droite = zone.x + zone.largeur + ECART
  const gauche = zone.x - bulle.largeur - ECART

  if (dessous <= yMax) return { x: xAligne, y: dessous }
  if (dessus >= MARGE) return { x: xAligne, y: dessus }
  if (droite <= xMax) return { x: droite, y: yAligne }
  if (gauche >= MARGE) return { x: gauche, y: yAligne }
  return { x: Math.max(MARGE, xMax), y: Math.max(MARGE, yMax) }
}
