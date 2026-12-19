import { describe, expect, it } from 'vitest'
import { ROLES, roleVersApi } from '@/app/role-context'
import { EST_ID_ECRAN } from '@/config/navigation'
import { sousSectionsDe } from '@/config/sous-sections'
import { parcoursAccessible, parcoursPourRole } from '@/features/tutoriel/config/parcours'
import { TEXTES_EN } from '@/i18n/textes.en'
import { TEXTES_IT } from '@/i18n/textes.it'
import { listerDroits } from '@/lib/mocks/droits-grand-bassam'

describe.each(ROLES.map(({ value }) => value))('parcours du rôle %s', (role) => {
  const { etapes, missions } = parcoursPourRole(role)

  it('compte de 5 à 8 étapes, de la bienvenue à l’aide', () => {
    expect(etapes.length).toBeGreaterThanOrEqual(5)
    expect(etapes.length).toBeLessThanOrEqual(8)
    expect(etapes[0]?.id).toBe('bienvenue')
    expect(etapes.at(-1)?.id).toBe('aide')
  })

  it('propose au moins deux missions, sans identifiant en double', () => {
    expect(missions.length).toBeGreaterThanOrEqual(2)
    expect(new Set(missions.map(({ id }) => id)).size).toBe(missions.length)
    expect(new Set(etapes.map(({ id }) => id)).size).toBe(etapes.length)
  })

  it('ne mène qu’à des écrans et des sous-sections qui existent', () => {
    for (const { lieu } of [...etapes, ...missions]) {
      if (!lieu) continue
      expect(EST_ID_ECRAN(lieu.ecran)).toBe(true)
      if (lieu.section) {
        expect(sousSectionsDe(lieu.ecran).map(({ id }) => id)).toContain(lieu.section)
      }
    }
  })

  it('ne mène qu’à des écrans ouverts au rôle dans la matrice de départ', () => {
    const ouverts = new Set(
      listerDroits()
        .filter((droit) => droit.role_code_role === roleVersApi(role))
        .map((droit) => droit.permission_code_permission),
    )
    const accessible = parcoursAccessible(role, (ecran) => ouverts.has(`ecran.${ecran}.lire`))
    expect(accessible.etapes).toHaveLength(etapes.length)
    expect(accessible.missions).toHaveLength(missions.length)
  })

  it('est traduit en anglais et en italien', () => {
    const textes = [
      ...etapes.flatMap(({ titre, texte }) => [titre, texte]),
      ...missions.flatMap(({ titre, aide }) => [titre, aide]),
    ]
    expect(textes.filter((texte) => !(texte in TEXTES_EN))).toEqual([])
    expect(textes.filter((texte) => !(texte in TEXTES_IT))).toEqual([])
  })
})

describe('parcoursAccessible', () => {
  it('retire les étapes et missions d’un écran fermé, et garde les étapes générales', () => {
    const { etapes, missions } = parcoursAccessible('direction', (ecran) => ecran !== 'stock')
    expect(etapes.some(({ lieu }) => lieu?.ecran === 'stock')).toBe(false)
    expect(missions.some(({ lieu }) => lieu.ecran === 'stock')).toBe(false)
    expect(etapes[0]?.id).toBe('bienvenue')
    expect(etapes.at(-1)?.id).toBe('aide')
  })
})
