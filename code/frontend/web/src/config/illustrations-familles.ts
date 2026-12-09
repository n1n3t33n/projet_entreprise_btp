/*
  Illustration de chaque famille d'articles.

  Tant qu'un article n'a pas de photo, sa vignette montre le pictogramme de sa
  famille sur une teinte de la charte. Les familles sont des données (table
  `categorie_article`) : un code inconnu reprend l'illustration de sa famille
  parente (`GO-XYZ` → `GO`), puis une illustration neutre. Aucune famille
  nouvelle n'apparaît donc sans image.
*/

import {
  Cube,
  Door,
  GridFour,
  Hammer,
  HardHat,
  type Icon,
  Mountains,
  Package,
  PaintRoller,
  Pipe,
  Plug,
  Wall,
} from '@phosphor-icons/react'

/** Teinte de fond et d'encre de la vignette (couleurs de la charte, pas de statut). */
export type TeinteIllustration = 'marine' | 'sarcelle' | 'sable' | 'ciel'

export type IllustrationFamille = {
  icone: Icon
  teinte: TeinteIllustration
}

const PAR_CODE: Record<string, IllustrationFamille> = {
  GO: { icone: Cube, teinte: 'sable' },
  'GO-CIM': { icone: Package, teinte: 'sable' },
  'GO-ACI': { icone: GridFour, teinte: 'marine' },
  'GO-AGR': { icone: Mountains, teinte: 'sable' },
  SO: { icone: Hammer, teinte: 'sarcelle' },
  'SO-MAC': { icone: Wall, teinte: 'sarcelle' },
  'SO-MEN': { icone: Door, teinte: 'sable' },
  EL: { icone: Plug, teinte: 'ciel' },
  PL: { icone: Pipe, teinte: 'ciel' },
  FIN: { icone: PaintRoller, teinte: 'sarcelle' },
  OUT: { icone: HardHat, teinte: 'marine' },
}

const PAR_DEFAUT: IllustrationFamille = { icone: Cube, teinte: 'marine' }

/** Illustration d'une famille : la sienne, sinon celle de sa famille parente. */
export function illustrationFamille(codeFamille: string | null | undefined): IllustrationFamille {
  if (!codeFamille) {
    return PAR_DEFAUT
  }
  const parent = codeFamille.split('-')[0] ?? ''
  return PAR_CODE[codeFamille] ?? PAR_CODE[parent] ?? PAR_DEFAUT
}
