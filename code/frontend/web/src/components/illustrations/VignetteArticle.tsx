/*
  Vignette d'un article : sa photo si elle existe, sinon l'illustration de sa
  famille (pictogramme sur une teinte de la charte, trame discrète).

  La photo se charge paresseusement ; si elle échoue (fichier retiré, réseau),
  la vignette retombe sur l'illustration au lieu d'une image cassée.
*/

import { useState } from 'react'
import { illustrationFamille, type TeinteIllustration } from '@/config/illustrations-familles'
import { cn } from '@/lib/cn'

type TailleVignette = 'sm' | 'md' | 'lg'

export type VignetteArticleProps = {
  /** Code de la famille de l'article (choisit l'illustration). */
  codeFamille: string | null
  /** Désignation : texte de remplacement de la photo. */
  designation: string
  /** Adresse de la photo de l'article, si elle existe. */
  photoUrl?: string | null
  taille?: TailleVignette
  className?: string
}

const DIMENSIONS: Record<TailleVignette, { boite: string; icone: number }> = {
  sm: { boite: 'size-9 rounded-controle', icone: 18 },
  md: { boite: 'size-14 rounded-controle', icone: 28 },
  lg: { boite: 'size-28 rounded-carte', icone: 56 },
}

const TEINTES: Record<TeinteIllustration, string> = {
  marine: 'bg-fond-alt text-marine',
  sarcelle: 'bg-sarcelle/12 text-sarcelle',
  sable: 'bg-or-clair text-or',
  ciel: 'bg-ciel/15 text-sarcelle',
}

export function VignetteArticle({
  codeFamille,
  designation,
  photoUrl,
  taille = 'sm',
  className,
}: VignetteArticleProps) {
  const [photoEnErreur, setPhotoEnErreur] = useState(false)
  const { boite, icone } = DIMENSIONS[taille]

  if (photoUrl && !photoEnErreur) {
    return (
      <img
        src={photoUrl}
        alt={designation}
        loading="lazy"
        decoding="async"
        onError={() => setPhotoEnErreur(true)}
        className={cn(boite, 'shrink-0 border border-bordure object-cover', className)}
      />
    )
  }

  const { icone: Icone, teinte } = illustrationFamille(codeFamille)
  return (
    <span
      aria-hidden
      className={cn(
        boite,
        'vignette-trame grid shrink-0 place-items-center',
        TEINTES[teinte],
        className,
      )}
    >
      <Icone size={icone} weight="duotone" />
    </span>
  )
}
