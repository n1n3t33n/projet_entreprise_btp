/*
  Envoi et retrait de la photo d'un article (catalogue, EF-REF-03 étendu ;
  hors MPD, ajoutée le 2026-12-09). La lecture est partagée :
  lib/api/photos-articles.
*/

import { http } from '@/lib/api/http'
import { adressePhotoArticle } from '@/lib/api/photos-articles'
import type { ArticleDto } from '@/features/referentiels/api/dto'

/** Remplace la photo ; renvoie sa nouvelle date (version). */
export async function envoyerPhotoArticle(
  idArticle: string,
  fichier: File,
): Promise<string | null> {
  const formulaire = new FormData()
  formulaire.append('photo', fichier)
  // L'en-tête par défaut du client est JSON : sans cette précision, axios
  // convertirait le formulaire en JSON et l'image ne partirait pas. Le
  // navigateur complète lui-même la frontière (boundary) du multipart.
  const reponse = await http.put<ArticleDto>(adressePhotoArticle(idArticle), formulaire, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return reponse.data.photo_maj
}

/** Retire la photo : l'article retrouve l'illustration de sa famille. */
export async function retirerPhotoArticle(idArticle: string): Promise<void> {
  await http.delete(adressePhotoArticle(idArticle))
}
