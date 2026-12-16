import type { Role } from '@/app/role-context'
import type { UrgenceAlerte } from '@/lib/seuils'

/*
  Paramètres réglables de l'application.

  Tout ce qui relève d'un choix d'exploitation — un facteur de seuil, une
  fréquence de rappel, une liste de destinataires, une durée d'affichage — est
  déclaré ici et nulle part ailleurs. Aucun composant ne lit ce fichier : un
  écran ou un fournisseur le consulte et transmet la valeur par propriété, pour
  qu'un composant reste réutilisable dans un contexte où le paramètre serait
  différent.

  Les réglages communs que l'administrateur peut changer — intervalles de rappel,
  escalade, durée des messages brefs — viennent désormais du serveur
  (`config/reglages.ts`, écran Administration → Réglages). Restent ici ceux que
  l'API ne sert pas encore.
*/

export type ParametresStock = {
  /**
   * Facteur appliqué au seuil d'alerte pour proposer un seuil de confort.
   *
   * Le seuil de confort est une donnée du référentiel, portée par chaque
   * article. Ce facteur ne s'y substitue pas : il sert à pré-remplir le champ
   * au moment où l'article est créé, et de valeur de repli à l'affichage pour
   * une fiche enregistrée avant que le champ n'existe.
   */
  facteurSeuilConfortParDefaut: number
}

/** Valeur indexée par degré d'urgence, hors niveau qui ne déclenche rien. */
type ParUrgence<T> = Record<Exclude<UrgenceAlerte, 'aucune'>, T>

/**
 * Rôles prévenus à chaque degré d'urgence.
 *
 * Les adresses ne sont pas stockées ici : elles viennent du compte de chaque
 * utilisateur. L'administrateur choisit les rôles concernés, et le serveur
 * résout la liste des adresses au moment de l'envoi. L'acquéreur, qui consulte
 * sans intervenir sur le stock, n'y figure jamais.
 */
export type DestinatairesAlertes = ParUrgence<Role[]>

export type ParametresAlertes = {
  /** Rôles prévenus, par degré d'urgence. */
  destinatairesParUrgence: DestinatairesAlertes
  /**
   * Suspend les rappels d'un article dès qu'une demande de réapprovisionnement
   * est en cours pour cet article.
   */
  suspendreSiReapprovisionnementEnCours: boolean
  /** Canaux de diffusion activés. */
  canaux: {
    /** Notification dans l'application, visible à la connexion. */
    inApp: boolean
    /** Courriel envoyé à l'adresse du compte des rôles retenus. */
    email: boolean
  }
}

export type ParametresApplication = {
  stock: ParametresStock
  alertes: ParametresAlertes
}

export const PARAMETRES_PAR_DEFAUT: ParametresApplication = {
  stock: {
    facteurSeuilConfortParDefaut: 2,
  },
  alertes: {
    destinatairesParUrgence: {
      surveillance: ['responsable_technique'],
      urgente: ['responsable_technique', 'administrateur'],
      immediate: ['responsable_technique', 'administrateur', 'direction'],
    },
    suspendreSiReapprovisionnementEnCours: true,
    canaux: {
      inApp: true,
      email: false,
    },
  },
}

/**
 * Seuil de confort retenu pour un article.
 *
 * Le référentiel fait foi : un article porte son propre seuil. La valeur de
 * repli n'intervient que pour une fiche qui n'en a pas encore, et reste un
 * paramètre modifiable plutôt qu'une constante enfouie dans un composant.
 */
export function resoudreSeuilConfort(
  seuilMini: number,
  seuilConfortArticle: number | null | undefined,
  parametres: ParametresStock = PARAMETRES_PAR_DEFAUT.stock,
): number {
  if (seuilConfortArticle !== null && seuilConfortArticle !== undefined) {
    return seuilConfortArticle
  }
  return seuilMini * parametres.facteurSeuilConfortParDefaut
}
