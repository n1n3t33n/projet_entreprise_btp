/*
  Libellés et tonalités d'interface du module stock.

  Centralise la traduction des valeurs métier en texte affichable et en
  tonalité de pilule. Deux règles de la charte s'y appliquent : aucun code
  interne n'est montré (§ 8), et le vocabulaire distingue les trois sens du mot
  « alerte » (niveau de stock, statut de validation, relance). Les trois
  familles de valeurs vivent ici pour qu'un changement de formulation ne touche
  qu'un fichier.
*/

import type { NiveauSeuil } from '@/lib/seuils'
import type { TonStatut } from '@/components/ui'
import type {
  SensMouvement,
  StatutValidationMouvement,
  TypeAlerteSeuil,
} from '@/features/stock/types'
import { tr } from '@/i18n/tr'

/** Libellé affiché d'un niveau de stock. */
export const LIBELLE_NIVEAU: Record<NiveauSeuil, string> = {
  vide: tr('Vide'),
  critique: tr('Critique'),
  mini: tr('Mini'),
  plein: tr('Plein'),
}

/** Tonalité de pilule associée à un niveau de stock. */
export const TON_NIVEAU: Record<NiveauSeuil, TonStatut> = {
  vide: 'danger',
  critique: 'alerte',
  mini: 'information',
  plein: 'succes',
}

/**
 * Libellé du statut de validation d'un mouvement.
 *
 * L'état « délai dépassé » correspond au statut resté sans décision au-delà du
 * délai ; le mot « alerte » est évité à l'écran pour ne pas le confondre avec
 * le niveau de stock.
 */
export const LIBELLE_STATUT_VALIDATION: Record<StatutValidationMouvement, string> = {
  enregistre: tr('Enregistré'),
  a_valider: tr('À valider'),
  en_alerte: tr('À valider — délai dépassé'),
  valide: tr('Validé'),
  rejete: tr('Refusé'),
  annule: tr('Annulé'),
}

/** Tonalité de pilule associée à un statut de validation. */
export const TON_STATUT_VALIDATION: Record<StatutValidationMouvement, TonStatut> = {
  enregistre: 'neutre',
  a_valider: 'information',
  en_alerte: 'alerte',
  valide: 'succes',
  rejete: 'danger',
  annule: 'neutre',
}

/** Libellé du sens d'un mouvement. */
export const LIBELLE_SENS: Record<SensMouvement, string> = {
  entree: tr('Entrée'),
  sortie: tr('Sortie'),
}

/** Libellé d'une nature d'alerte, au pluriel du bandeau (« 2 sous le seuil critique »). */
export const LIBELLE_TYPE_ALERTE: Record<TypeAlerteSeuil, string> = {
  stock_negatif: tr('en stock négatif'),
  seuil_critique: tr('sous le seuil critique'),
  validation_en_retard: tr('sortie(s) sans décision dans le délai'),
  seuil_minimal: tr('sous le seuil minimal'),
}

/** Tonalité de la pastille d'une nature d'alerte. */
export const TON_TYPE_ALERTE: Record<TypeAlerteSeuil, TonStatut> = {
  stock_negatif: 'danger',
  seuil_critique: 'alerte',
  validation_en_retard: 'alerte',
  seuil_minimal: 'information',
}
