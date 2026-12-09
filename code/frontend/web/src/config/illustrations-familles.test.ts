import { Cube, Mountains, Wall } from '@phosphor-icons/react'
import { describe, expect, it } from 'vitest'
import { illustrationFamille } from '@/config/illustrations-familles'

describe('illustration des familles d’articles', () => {
  it('donne l’illustration propre à une famille connue', () => {
    expect(illustrationFamille('GO-AGR').icone).toBe(Mountains)
    expect(illustrationFamille('SO-MAC').icone).toBe(Wall)
  })

  it('reprend la famille parente pour un code inconnu', () => {
    expect(illustrationFamille('GO-NOUVEAU')).toEqual(illustrationFamille('GO'))
  })

  it('retombe sur une illustration neutre sans famille', () => {
    expect(illustrationFamille(null).icone).toBe(Cube)
    expect(illustrationFamille('INCONNU').icone).toBe(Cube)
  })
})
