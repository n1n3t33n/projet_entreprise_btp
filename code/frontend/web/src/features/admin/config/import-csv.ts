/*
  Fichiers attendus par l'import CSV (EF-ADM-02), cible par cible.

  Reprend les colonnes que le serveur déclare pour chaque cible (noms du MPD,
  I-37) : l'écran les montre avant l'envoi, avec un exemple, pour qu'un
  fichier soit juste du premier coup. Le serveur reste seul juge : il
  reconnaît les colonnes par leur nom, dans n'importe quel ordre, et refuse
  une colonne inconnue ou une colonne obligatoire absente.
*/

import type { CibleImport } from '@/features/admin/types/import-csv'
import { tr } from '@/i18n/tr'

export type ColonneImport = {
  /** Nom exact attendu dans l'en-tête du fichier. */
  nom: string
  obligatoire: boolean
}

export type DescriptionCible = {
  libelle: string
  colonnes: readonly ColonneImport[]
  /** Fichier d'exemple : en-tête puis une ligne, séparateur « ; ». */
  exemple: string
}

const requise = (nom: string): ColonneImport => ({ nom, obligatoire: true })
const facultative = (nom: string): ColonneImport => ({ nom, obligatoire: false })

/** Cibles dans l'ordre logique d'un premier chargement. */
export const CIBLES_IMPORT: readonly CibleImport[] = ['chantiers', 'magasins', 'articles', 'stock']

export const DESCRIPTION_CIBLE: Record<CibleImport, DescriptionCible> = {
  chantiers: {
    libelle: tr('Chantiers'),
    colonnes: [
      requise('code'),
      requise('nom'),
      facultative('programme'),
      facultative('date_debut'),
    ],
    exemple: 'code;nom;programme;date_debut\nCH-GB2;Grand-Bassam phase 2;Programme 2;2027-01-15',
  },
  magasins: {
    libelle: tr('Magasins'),
    colonnes: [requise('code'), requise('nom'), requise('chantier')],
    exemple: 'code;nom;chantier\nMAG-ANNEXE;Magasin annexe;CH-GB',
  },
  articles: {
    libelle: tr('Catalogue des articles'),
    colonnes: [
      requise('code'),
      requise('designation'),
      requise('unite'),
      facultative('origine'),
      facultative('famille'),
      facultative('code_barre'),
    ],
    exemple: 'code;designation;unite;origine;famille\nCIM-35;Ciment CPJ 35;SAC;ACHAT;GO-CIM',
  },
  stock: {
    libelle: tr('Stock de départ'),
    colonnes: [
      requise('magasin'),
      requise('article'),
      requise('quantite'),
      facultative('seuil_minimal'),
      facultative('seuil_critique'),
    ],
    exemple: 'magasin;article;quantite;seuil_minimal;seuil_critique\nGB-CENTRAL;A0001;120;50;20',
  },
}

/** Vrai si la valeur est une cible connue (corps de requête, choix d'écran). */
export function estCibleImport(valeur: unknown): valeur is CibleImport {
  return typeof valeur === 'string' && (CIBLES_IMPORT as readonly string[]).includes(valeur)
}
