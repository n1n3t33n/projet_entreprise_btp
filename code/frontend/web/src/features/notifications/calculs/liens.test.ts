import { describe, expect, it } from 'vitest'
import { lienNotification } from '@/features/notifications/calculs/liens'
import type { Notification } from '@/features/notifications/types'

function notification(codeType: string): Notification {
  return {
    idNotification: 'N1',
    codeType,
    libelleType: '',
    message: '',
    dateCreation: '2026-12-21T08:00:00Z',
    estLue: false,
    idObjet: null,
  }
}

describe('lien d’une notification', () => {
  it('mène à l’écran qui permet d’agir', () => {
    expect(lienNotification(notification('ETAPE_A_CONTROLER'))).toBe('/avancement/a-valider')
    expect(lienNotification(notification('ETAPE_BLOQUEE'))).toBe('/avancement?logements=bloques')
    expect(lienNotification(notification('SORTIE_A_VALIDER'))).toBe('/stock/a-valider')
    expect(lienNotification(notification('ANOMALIE_SYNCHRONISATION'))).toBe('/synchronisation')
    expect(lienNotification(notification('ETAPE_FRANCHIE'))).toBe('/espace-acquereur')
  })

  it('un type inconnu se lit sans lien', () => {
    expect(lienNotification(notification('TYPE_FUTUR'))).toBeNull()
  })
})
