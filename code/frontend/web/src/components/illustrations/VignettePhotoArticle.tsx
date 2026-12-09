/*
  Vignette d'un article qui va chercher sa photo réelle quand il en a une.
  Le chargement est confié à `usePhotoArticle` ; l'affichage (photo ou
  illustration de la famille) reste celui de `VignetteArticle`.
*/

import {
  VignetteArticle,
  type VignetteArticleProps,
} from '@/components/illustrations/VignetteArticle'
import { usePhotoArticle } from '@/lib/hooks/usePhotoArticle'

export type VignettePhotoArticleProps = Omit<VignetteArticleProps, 'photoUrl'> & {
  idArticle: string
  /** Date de la photo (version), `null` si l'article n'en a pas. */
  photoMaj: string | null
}

export function VignettePhotoArticle({
  idArticle,
  photoMaj,
  ...vignette
}: VignettePhotoArticleProps) {
  const photoUrl = usePhotoArticle(idArticle, photoMaj)
  // La clé remet à zéro l'éventuel échec d'affichage d'une version précédente.
  return <VignetteArticle key={photoUrl ?? 'illustration'} {...vignette} photoUrl={photoUrl} />
}
