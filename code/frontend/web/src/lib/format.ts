/*
  Formatage d'affichage partagé, en conventions françaises.

  Exemplaire unique consommé par tous les modules. Il regroupe les fonctions
  qui existaient en double ou en triple dans les dossiers `presentation/` des
  modules stock, avancement et référentiels jusqu'à l'étape 7. Les libellés
  métier (statuts, origines…) restent, eux, dans chaque module : seul le
  formatage générique (nombres, dates, unités) est mutualisé ici.
*/

import { LOCALE_COURANTE } from '@/i18n/tr'

const FORMAT_QUANTITE = new Intl.NumberFormat(LOCALE_COURANTE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
})

const FORMAT_SURFACE = new Intl.NumberFormat(LOCALE_COURANTE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const FORMAT_DATE = new Intl.DateTimeFormat(LOCALE_COURANTE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const FORMAT_DATE_HEURE = new Intl.DateTimeFormat(LOCALE_COURANTE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Quantité avec son unité, par exemple « 12,5 sac » (trois décimales au plus, comme `numeric(14,3)`). */
export function formatQuantite(valeur: number, unite?: string): string {
  const nombre = FORMAT_QUANTITE.format(valeur)
  return unite ? `${nombre} ${accorderUnite(unite, valeur)}` : nombre
}

/**
 * Accorde une unité écrite en toutes lettres : « 1 sac », « 12 sacs »,
 * « 3 rouleaux ». Les symboles (kg, m², ml) et les mots déjà au pluriel ne
 * changent pas.
 */
export function accorderUnite(unite: string, valeur: number): string {
  const estMot = /^[a-zà-ÿ]{3,}$/i.test(unite)
  if (!estMot || Math.abs(valeur) < 2 || /[sxz]$/i.test(unite)) {
    return unite
  }
  return /(eau|eu|au)$/i.test(unite) ? `${unite}x` : `${unite}s`
}

/** Surface en m², par exemple « 72,5 m² ». */
export function formatSurface(valeur: number): string {
  return `${FORMAT_SURFACE.format(valeur)} m²`
}

/** Pourcentage arrondi à l'entier, par exemple « 72 % ». */
export function formatPourcentage(valeur: number): string {
  return `${Math.round(valeur)} %`
}

/** Date au format jour/mois/année ; tiret cadratin si absente ou invalide. */
export function formatDate(iso: string | null): string {
  if (!iso) {
    return '—'
  }
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : FORMAT_DATE.format(date)
}

const FORMAT_JOUR_COURT = new Intl.DateTimeFormat(LOCALE_COURANTE, {
  day: '2-digit',
  month: 'short',
})

/** Jour court (« 03 nov. »), pour les graduations d'un graphique dans le temps. */
export function formatJourCourt(iso: string): string {
  const date = new Date(`${iso.slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? iso : FORMAT_JOUR_COURT.format(date)
}

/** Date et heure, pour l'horodatage d'un mouvement ou d'un événement. */
export function formatDateHeure(iso: string | null): string {
  if (!iso) {
    return '—'
  }
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : FORMAT_DATE_HEURE.format(date)
}
