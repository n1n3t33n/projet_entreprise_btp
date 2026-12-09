/*
  Adresse locale (object URL) de la photo d'un article, ou `null`.

  Rien n'est demandé au serveur si l'article n'a pas de photo (`photoMaj`
  nul). La date de la photo sert de version : une photo remplacée est
  rechargée, une photo inchangée ne l'est pas. L'adresse locale est libérée
  dès qu'elle ne sert plus (pas de fuite de mémoire).

  Un échec de lecture n'est pas une erreur pour l'écran : la vignette garde
  l'illustration de la famille, qui reste une information juste.
*/

import { useEffect, useState } from 'react'
import { chargerPhotoArticle } from '@/lib/api/photos-articles'

type PhotoChargee = { cle: string; url: string }

export function usePhotoArticle(idArticle: string, photoMaj: string | null): string | null {
  const [photo, setPhoto] = useState<PhotoChargee | null>(null)
  const cle = photoMaj ? `${idArticle}@${photoMaj}` : null

  useEffect(() => {
    if (!cle) {
      return
    }
    let annule = false
    let url: string | null = null
    chargerPhotoArticle(idArticle)
      .then((blob) => {
        if (annule) {
          return
        }
        url = URL.createObjectURL(blob)
        setPhoto({ cle, url })
      })
      .catch(() => {
        // Voir l'en-tête : l'illustration de la famille reste affichée.
      })
    return () => {
      annule = true
      if (url) {
        URL.revokeObjectURL(url)
      }
    }
  }, [idArticle, cle])

  // Une adresse d'une version précédente n'est jamais rendue.
  return photo && photo.cle === cle ? photo.url : null
}
