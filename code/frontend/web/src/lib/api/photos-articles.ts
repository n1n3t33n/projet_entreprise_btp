/*
  Lecture de la photo d'un article (hors MPD, ajoutée le 2026-12-09),
  partagée par le stock et le catalogue. La photo est protégée comme le reste
  de l'API : elle se lit par le client HTTP (avec le jeton) sous forme de
  blob, jamais par une adresse directe dans une balise <img>. L'envoi et le
  retrait relèvent du catalogue (features/referentiels/api/photos).
*/

import { http } from '@/lib/api/http'

export function adressePhotoArticle(idArticle: string): string {
  return `/referentiels/articles/${idArticle}/photo`
}

/** Image de l'article (WebP produit par le serveur). */
export async function chargerPhotoArticle(idArticle: string): Promise<Blob> {
  const reponse = await http.get<Blob>(adressePhotoArticle(idArticle), { responseType: 'blob' })
  return reponse.data
}
