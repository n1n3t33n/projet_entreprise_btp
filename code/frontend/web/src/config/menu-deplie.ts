/*
  Sous-sections dépliées dans le menu latéral.

  Par défaut, seul l'écran ouvert montre ses sous-sections. Chaque écran qui
  en a porte un bouton « déplier / replier » : le choix de l'utilisateur
  l'emporte sur ce défaut et il est conservé d'une visite à l'autre.

  Les choix sont un objet simple { écran: déplié ? } ; un écran absent suit
  le défaut. Toutes les fonctions rendent un nouvel objet (pas de mutation).
*/

import type { IdEcran } from '@/config/navigation'

export type ChoixDepliage = Readonly<Partial<Record<IdEcran, boolean>>>

/** Clé du stockage local où les choix sont conservés. */
export const CLE_MENU_DEPLIE = 'chantiersync.menu.deplie'

/** L'écran montre-t-il ses sous-sections ? Choix explicite, sinon « est l'écran ouvert ». */
export function estDeplie(choix: ChoixDepliage, ecran: IdEcran, ecranOuvert: boolean): boolean {
  return choix[ecran] ?? ecranOuvert
}

/** Inverse l'état affiché de l'écran et retient ce choix. */
export function basculer(
  choix: ChoixDepliage,
  ecran: IdEcran,
  ecranOuvert: boolean,
): ChoixDepliage {
  return { ...choix, [ecran]: !estDeplie(choix, ecran, ecranOuvert) }
}

/** Relit les choix enregistrés ; un contenu absent ou abîmé donne « aucun choix ». */
export function lireChoix(texte: string | null): ChoixDepliage {
  if (!texte) {
    return {}
  }
  try {
    const brut: unknown = JSON.parse(texte)
    if (typeof brut !== 'object' || brut === null || Array.isArray(brut)) {
      return {}
    }
    // On ne garde que les valeurs booléennes : le reste est ignoré.
    return Object.fromEntries(
      Object.entries(brut).filter(([, valeur]) => typeof valeur === 'boolean'),
    ) as ChoixDepliage
  } catch {
    return {}
  }
}

/** Texte à enregistrer pour les choix donnés. */
export function ecrireChoix(choix: ChoixDepliage): string {
  return JSON.stringify(choix)
}
