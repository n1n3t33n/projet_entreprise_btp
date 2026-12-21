import { describe, expect, it } from 'vitest'
import { mapperReglages, REGLAGES_PAR_DEFAUT } from '@/config/reglages'

describe('réglages servis par l’API', () => {
  it('convertit les textes du serveur dans les unités de l’écran', () => {
    expect(
      mapperReglages({
        message_bref_s: '8',
        lignes_par_page: '25',
        compteur_notifications_s: '30',
      }),
    ).toEqual({
      dureeToastMs: 8000,
      lignesParPage: 25,
      intervalleNotificationsMs: 30_000,
    })
  })

  it('garde la valeur de repli quand une valeur manque ou est inutilisable', () => {
    expect(mapperReglages({})).toEqual(REGLAGES_PAR_DEFAUT)
    expect(mapperReglages({ message_bref_s: '0', lignes_par_page: 'abc' })).toEqual(
      REGLAGES_PAR_DEFAUT,
    )
  })
})
