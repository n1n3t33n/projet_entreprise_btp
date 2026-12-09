import { describe, expect, it } from 'vitest'
import { TAILLE_MAX_PHOTO_OCTETS, erreurFichierPhoto } from '@/features/referentiels/calculs/photo'

describe('contrôle d’une photo d’article avant envoi', () => {
  it('accepte les formats JPEG, PNG et WebP jusqu’à 5 Mo', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(erreurFichierPhoto({ type, size: TAILLE_MAX_PHOTO_OCTETS })).toBeNull()
    }
  })

  it('refuse un autre format', () => {
    expect(erreurFichierPhoto({ type: 'image/gif', size: 10 })).toMatch(/Formats acceptés/)
    expect(erreurFichierPhoto({ type: 'application/pdf', size: 10 })).not.toBeNull()
  })

  it('refuse un fichier vide ou trop lourd', () => {
    expect(erreurFichierPhoto({ type: 'image/png', size: 0 })).toMatch(/vide/)
    expect(erreurFichierPhoto({ type: 'image/png', size: TAILLE_MAX_PHOTO_OCTETS + 1 })).toMatch(
      /5 Mo/,
    )
  })
})
