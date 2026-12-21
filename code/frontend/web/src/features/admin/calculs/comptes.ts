/*
  Règles d'édition d'un compte nominatif.

  Un administrateur ne désactive pas son propre compte : la désactivation
  coupe l'accès sur-le-champ, sans retour possible s'il est seul à
  administrer. Un autre administrateur doit le faire. Le serveur applique la
  même règle (motif AUTO_DESACTIVATION) et fait foi ; ici, on évite seulement
  de proposer un geste qui sera refusé.
*/

import type { Utilisateur } from '@/features/auth/types/domaine'

/**
 * Vrai si le statut (actif / désactivé) peut être changé dans le formulaire :
 * toujours pour une création ou le compte d'un tiers, jamais pour le compte
 * de la personne connectée.
 */
export function peutChangerStatut(
  compte: Pick<Utilisateur, 'id'> | null,
  idConnecte: string | null | undefined,
): boolean {
  return compte === null || !idConnecte || compte.id !== idConnecte
}
