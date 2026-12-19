/*
  Simulation de l'analyse et de l'import CSV des référentiels (EF-ADM-02).

  Reproduit les règles du serveur (`socle/importation.py`) :
  - première ligne = en-tête ; séparateur « ; » s'il figure dans l'en-tête,
    sinon « , » ;
  - colonnes reconnues par leur NOM (config/import-csv), dans n'importe quel
    ordre ; une colonne inconnue ou une colonne obligatoire absente refuse le
    fichier entier (400, raison sur le champ `contenu`) ;
  - chaque ligne : colonnes obligatoires renseignées, pas deux fois la même
    clé, puis quelques contrôles de forme (origine, date, nombres).
  Les contrôles qui demandent la base (code déjà pris, magasin inconnu…) ne
  sont pas simulés. L'import simulé n'écrit rien : il compte les lignes
  valides, et refuse (409 RIEN_A_IMPORTER) quand il n'y en a aucune.
*/

import { DESCRIPTION_CIBLE } from '@/features/admin/config/import-csv'
import type { CibleImport } from '@/features/admin/types/import-csv'
import type { LigneImportDto, RapportImportDto } from '@/features/admin/api/import-csv-dto'
import type { ErreurApiDto } from '@/lib/api/erreurs'

/** Résultat d'une analyse simulée : un rapport, ou le refus du fichier entier. */
export type AnalyseSimulee =
  { ok: true; rapport: RapportImportDto } | { ok: false; erreur: ErreurApiDto }

type Ligne = Record<string, string>

/** Colonnes qui identifient une ligne, comme les cibles du serveur. */
const CLE: Record<CibleImport, readonly string[]> = {
  chantiers: ['code'],
  magasins: ['code'],
  articles: ['code'],
  stock: ['magasin', 'article'],
}

const ORIGINES = ['ACHAT', 'PRODUCTION_INTERNE', 'RECUPERATION']

function refus(raison: string): AnalyseSimulee {
  return {
    ok: false,
    erreur: {
      motif: 'DONNEES_INVALIDES',
      message: 'Certaines informations sont manquantes ou incorrectes.',
      details: { contenu: [raison] },
    },
  }
}

function estNombrePositif(valeur: string): boolean {
  const nombre = Number(valeur.replace(',', '.'))
  return valeur.trim() !== '' && Number.isFinite(nombre) && nombre >= 0
}

function estDate(valeur: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(valeur) || /^\d{2}\/\d{2}\/\d{4}$/.test(valeur)
}

/** Contrôles de forme propres à chaque cible (ceux qui ne demandent pas la base). */
function erreurDeForme(cible: CibleImport, ligne: Ligne): string | null {
  if (cible === 'articles' && ligne.origine && !ORIGINES.includes(ligne.origine.toUpperCase())) {
    return `« origine » doit valoir ${ORIGINES.join(', ')}`
  }
  if (cible === 'chantiers' && ligne.date_debut && !estDate(ligne.date_debut)) {
    return '« date_debut » doit être une date (AAAA-MM-JJ ou JJ/MM/AAAA)'
  }
  if (cible === 'stock') {
    if (!estNombrePositif(ligne.quantite ?? '')) {
      return '« quantite » doit être un nombre positif ou nul'
    }
    if (Boolean(ligne.seuil_minimal) !== Boolean(ligne.seuil_critique)) {
      return '« seuil_minimal » et « seuil_critique » se renseignent ensemble'
    }
  }
  return null
}

function lireRangees(contenu: string): string[][] {
  const lignes = contenu
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((ligne) => ligne.trim() !== '')
  const separateur = (lignes[0] ?? '').includes(';') ? ';' : ','
  return lignes.map((ligne) => ligne.split(separateur).map((cellule) => cellule.trim()))
}

/** Analyse le contenu CSV pour une cible, comme `POST /import/analyse`. */
export function analyserImportMock(cible: CibleImport, contenu: string): AnalyseSimulee {
  const attendues = DESCRIPTION_CIBLE[cible].colonnes
  const connues = attendues.map((colonne) => colonne.nom)
  const [entete, ...rangees] = lireRangees(contenu)
  if (!entete) {
    return refus('Le fichier est vide.')
  }
  const noms = entete.map((nom) => nom.toLowerCase())
  const inconnues = noms.filter((nom) => !connues.includes(nom))
  if (inconnues.length > 0) {
    return refus(
      `Colonne(s) inconnue(s) : ${inconnues.join(', ')}. Colonnes possibles : ${connues.join(', ')}.`,
    )
  }
  const manquantes = attendues.filter((c) => c.obligatoire && !noms.includes(c.nom))
  if (manquantes.length > 0) {
    return refus(
      `Colonne(s) obligatoire(s) absente(s) : ${manquantes.map((c) => c.nom).join(', ')}.`,
    )
  }

  const clesVues = new Set<string>()
  const lignes: LigneImportDto[] = rangees.map((rangee, index) => {
    const ligne: Ligne = Object.fromEntries(
      connues.map((nom) => [nom, noms.includes(nom) ? (rangee[noms.indexOf(nom)] ?? '') : '']),
    )
    const obligatoireVide = attendues.find((c) => c.obligatoire && !ligne[c.nom])
    const cle = CLE[cible].map((nom) => ligne[nom]).join(' / ')
    let erreur: string | null = null
    if (obligatoireVide) {
      erreur = `« ${obligatoireVide.nom} » est obligatoire`
    } else if (clesVues.has(cle.toUpperCase())) {
      erreur = `« ${cle} » apparaît deux fois dans le fichier`
    } else {
      clesVues.add(cle.toUpperCase())
      erreur = erreurDeForme(cible, ligne)
    }
    return { numero: index + 1, valeurs: connues.map((nom) => ligne[nom] ?? ''), erreur }
  })

  const nombreErreurs = lignes.filter((ligne) => ligne.erreur !== null).length
  return {
    ok: true,
    rapport: {
      cible,
      colonnes: connues,
      lignes,
      nombre_valides: lignes.length - nombreErreurs,
      nombre_erreurs: nombreErreurs,
    },
  }
}
