import { describe, expect, it } from 'vitest'
import { partieVisible, placerBulle } from '@/features/tutoriel/calculs/placement'

const FENETRE = { largeur: 1280, hauteur: 800 }
const BULLE = { largeur: 360, hauteur: 200 }

describe('placerBulle', () => {
  it('centre la bulle quand rien n’est éclairé', () => {
    expect(placerBulle(null, BULLE, FENETRE)).toEqual({ x: 460, y: 300 })
  })

  it('la place sous la zone quand il y a la place', () => {
    const zone = { x: 400, y: 100, largeur: 400, hauteur: 120 }
    expect(placerBulle(zone, BULLE, FENETRE)).toEqual({ x: 420, y: 234 })
  })

  it('la place au-dessus d’une zone en bas de fenêtre', () => {
    const zone = { x: 400, y: 600, largeur: 400, hauteur: 150 }
    expect(placerBulle(zone, BULLE, FENETRE)).toEqual({ x: 420, y: 386 })
  })

  it('la place à droite d’une colonne pleine hauteur, comme le menu', () => {
    const zone = { x: 0, y: 0, largeur: 256, hauteur: 800 }
    expect(placerBulle(zone, BULLE, FENETRE)).toEqual({ x: 270, y: 16 })
  })

  it('reste dans la fenêtre, même étroite', () => {
    const etroite = { largeur: 360, hauteur: 740 }
    const bulle = { largeur: 328, hauteur: 220 }
    for (const zone of [
      { x: 300, y: 10, largeur: 40, hauteur: 40 },
      { x: 16, y: 60, largeur: 328, hauteur: 680 },
    ]) {
      const { x, y } = placerBulle(zone, bulle, etroite)
      expect(x).toBe(16)
      expect(y).toBeGreaterThanOrEqual(16)
      expect(y + bulle.hauteur).toBeLessThanOrEqual(740 - 16)
    }
  })
})

describe('partieVisible', () => {
  it('coupe ce qui dépasse de la fenêtre', () => {
    const zone = { x: -10, y: 700, largeur: 400, hauteur: 900 }
    expect(partieVisible(zone, FENETRE)).toEqual({ x: 0, y: 700, largeur: 390, hauteur: 100 })
  })

  it('rend une zone vide hors de la fenêtre', () => {
    const zone = { x: 0, y: 900, largeur: 400, hauteur: 100 }
    expect(partieVisible(zone, FENETRE).hauteur).toBe(0)
  })
})
