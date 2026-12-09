/*
  Contrôle d'une photo d'article avant envoi. Le serveur refait tous ces
  contrôles (et davantage) : celui-ci évite seulement un envoi inutile et
  donne un message clair tout de suite.
*/

/** Mêmes formats et même plafond que le serveur (referentiels/photos.py). */
export const TYPES_PHOTO_ACCEPTES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const TAILLE_MAX_PHOTO_OCTETS = 5 * 1024 * 1024

export type FichierPhoto = { type: string; size: number }

/** Message d'erreur à afficher, ou `null` si le fichier peut être envoyé. */
export function erreurFichierPhoto(fichier: FichierPhoto): string | null {
  if (!(TYPES_PHOTO_ACCEPTES as readonly string[]).includes(fichier.type)) {
    return 'Formats acceptés : JPEG, PNG ou WebP.'
  }
  if (fichier.size === 0) {
    return 'Ce fichier est vide.'
  }
  if (fichier.size > TAILLE_MAX_PHOTO_OCTETS) {
    return "L'image dépasse 5 Mo."
  }
  return null
}
