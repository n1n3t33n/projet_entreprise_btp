/* Libellés des réglages de l'application. */

import type { ErreurSaisie } from '@/features/admin/calculs/reglages'
import type { FamilleReglage, ReglageApplication } from '@/features/admin/types/reglages'
import { tr } from '@/i18n/tr'

export const LIBELLE_FAMILLE: Record<FamilleReglage, string> = {
  rafraichissement: tr('Actualisation des données'),
  alertes: tr('Alertes et messages'),
  sessions: tr('Sessions et sécurité'),
  conservation: tr('Conservation et listes'),
  organisation: tr('Organisation du travail'),
}

/** Valeur lisible, avec son unité : « 8 h », « Oui ». */
export function valeurLisible(reglage: ReglageApplication, valeur: string): string {
  if (reglage.type === 'booleen') {
    return valeur === 'true' ? tr('Oui') : tr('Non')
  }
  return reglage.unite ? `${valeur} ${tr(reglage.unite)}` : valeur
}

export function messageErreur(reglage: ReglageApplication, erreur: ErreurSaisie): string {
  if (erreur === 'minimum') {
    return tr('La valeur minimale est {n}.', { n: reglage.minimum ?? 0 })
  }
  if (erreur === 'maximum') {
    return tr('La valeur maximale est {n}.', { n: reglage.maximum ?? 0 })
  }
  return reglage.type === 'entier' ? tr('Saisir un nombre entier.') : tr('Saisir un nombre valide.')
}

/** Aide sous le champ : bornes permises et valeur du serveur. */
export function aideReglage(reglage: ReglageApplication): string {
  const defaut = tr('Par défaut : {valeur}', {
    valeur: valeurLisible(reglage, reglage.valeurDefaut),
  })
  if (reglage.minimum === null || reglage.maximum === null) {
    return defaut
  }
  const bornes = tr('De {min} à {max}', { min: reglage.minimum, max: reglage.maximum })
  return `${bornes} · ${defaut}`
}
