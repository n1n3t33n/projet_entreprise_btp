/*
  Tests de la règle d'affichage des attentes (lib/chargement/paliers).
  Ils fixent les bornes exactes : 2 s et 5 s, comprises dans le palier suivant.
*/

import { describe, expect, it } from 'vitest'
import {
  INTERVALLE_MESSAGE_MS,
  palierPourDuree,
  rangMessage,
  SEUIL_INDICATEUR_MS,
  SEUIL_MESSAGE_MS,
} from '@/lib/chargement/paliers'

describe('palierPourDuree', () => {
  it("n'affiche rien pendant les deux premières secondes", () => {
    expect(palierPourDuree(0)).toBe('silence')
    expect(palierPourDuree(SEUIL_INDICATEUR_MS - 1)).toBe('silence')
  })

  it('affiche un indicateur simple de 2 à 5 secondes', () => {
    expect(palierPourDuree(SEUIL_INDICATEUR_MS)).toBe('indicateur')
    expect(palierPourDuree(SEUIL_MESSAGE_MS - 1)).toBe('indicateur')
  })

  it('ajoute une phrase au-delà de 5 secondes', () => {
    expect(palierPourDuree(SEUIL_MESSAGE_MS)).toBe('message')
    expect(palierPourDuree(60_000)).toBe('message')
  })

  it('garde les seuils annoncés à 2 s et 5 s', () => {
    expect(SEUIL_INDICATEUR_MS).toBe(2000)
    expect(SEUIL_MESSAGE_MS).toBe(5000)
  })
})

describe('rangMessage', () => {
  it('commence par la première phrase', () => {
    expect(rangMessage(SEUIL_MESSAGE_MS, 3)).toBe(0)
  })

  it('passe à la phrase suivante à chaque intervalle', () => {
    expect(rangMessage(SEUIL_MESSAGE_MS + INTERVALLE_MESSAGE_MS, 3)).toBe(1)
    expect(rangMessage(SEUIL_MESSAGE_MS + 2 * INTERVALLE_MESSAGE_MS, 3)).toBe(2)
  })

  it('reste sur la dernière phrase au lieu de reboucler', () => {
    expect(rangMessage(SEUIL_MESSAGE_MS + 50 * INTERVALLE_MESSAGE_MS, 3)).toBe(2)
  })

  it('renvoie 0 avant le second seuil ou sans phrase disponible', () => {
    expect(rangMessage(1000, 3)).toBe(0)
    expect(rangMessage(SEUIL_MESSAGE_MS + INTERVALLE_MESSAGE_MS, 0)).toBe(0)
  })
})
