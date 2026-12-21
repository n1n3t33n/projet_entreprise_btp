/*
  Formes servies par l'API Django REST, calquées sur le schéma physique
  (MPD-4) : noms en `snake_case`, clés étrangères suffixées par leur table,
  quantités `numeric(14,3)` transportées en chaîne, énumérés en `UPPER_SNAKE`.

  Ces types ne sortent jamais de la couche `api` : `mapping.ts` les convertit en
  types du domaine. C'est le seul endroit qui connaît le schéma de la base, ce
  qui permet de changer ce schéma sans toucher aux écrans.
*/

/** Niveau de stock stocké (`stock_courant.niveau_alerte`, `alerte.niveau`). */
export type NiveauAlerteDb = 'NORMAL' | 'MINIMAL' | 'CRITIQUE' | 'VIDE'

/** Statut de validation stocké (`mouvement_stock.statut_validation`). */
export type StatutValidationDb =
  'ENREGISTRE' | 'A_VALIDER' | 'EN_ALERTE' | 'VALIDE' | 'REJETE' | 'ANNULE'

export type UniteMesureDto = {
  code_unite: string
  libelle: string
  type_unite: string
}

export type FamilleDto = {
  code_categorie: string
  libelle: string
  code_parent: string | null
}

export type MagasinDto = {
  id_magasin: string
  code: string
  libelle: string
  id_chantier: string
  libelle_chantier: string
}

export type ArticleDto = {
  id_article: string
  code: string
  designation: string
  /** `UPPER_SNAKE` (MPD-3) : ACHAT, PRODUCTION_INTERNE, RECUPERATION. */
  origine: string
  code_barre: string | null
  actif: boolean
  unite_base: UniteMesureDto
  /** `null` pour un article sans famille (écart B3). */
  code_categorie: string | null
  /** Date de la photo (version), null sans photo. Hors MPD. */
  photo_maj: string | null
}

export type TypeMouvementDto = {
  code_type_mouvement: string
  libelle: string
  /** Entier : > 0 pour une entrée, < 0 pour une sortie. */
  sens: number
  motif_obligatoire: boolean
  destination_obligatoire: boolean
}

/**
 * Ligne jointe servie par `GET /magasins/{id}/stock` : l'article, ses seuils
 * pour ce magasin et son état courant, en une seule réponse.
 */
export type LigneStockDto = {
  article: ArticleDto
  libelle_famille: string
  seuil: {
    id_seuil: string
    seuil_minimal: string
    seuil_critique: string
    actif: boolean
  }
  stock: {
    quantite: string
    date_calcul: string
    niveau_alerte: NiveauAlerteDb
  }
}

export type MouvementStockDto = {
  uuid: string
  article_id_article: string
  magasin_id_magasin: string
  logement_id_logement: string | null
  type_mouvement_code_type_mouvement: string
  sens: number
  quantite_saisie: string
  quantite_base: string
  date_operation: string
  horodatage_serveur: string | null
  statut_validation: StatutValidationDb
  reference_externe: string | null
  utilisateur_id_utilisateur: string
  nom_auteur: string
  motif: string | null
  /** Ajouts compatibles B3 (écarts Q-L) : servis par le serveur réel. */
  code_unite?: string
  corps_etat?: string | null
  beneficiaire?: string | null
  horodatage_appareil?: string | null
  /** Mouvement d'origine, pour un contre-mouvement (`ANN_PLUS`, `ANN_MOINS`). */
  mouvement_annule_uuid?: string | null
  /** Écart d'horloge de l'appareil au-delà de la tolérance (RG-S11). */
  derive_horloge?: boolean
}

/** Décision sur une sortie à valider (`POST /mouvements/{uuid}/validation`). */
export type DecisionDb = 'ACCEPTE' | 'REFUSE'

/** Alerte ouverte servie par `GET /stock/alertes` (EF-STK-07). */
export type AlerteDto = {
  id_alerte: string
  type_alerte: 'SEUIL_MINIMAL' | 'SEUIL_CRITIQUE' | 'STOCK_NEGATIF' | 'VALIDATION_EN_RETARD'
  niveau: NiveauAlerteDb
  message: string
  date_emission: string
  statut: 'OUVERTE' | 'TRAITEE'
  article_id_article: string
  magasin_id_magasin: string
  designation: string
}

/** Logement du chantier servi par `GET /chantiers/{id}/logements` (MPD-2, joint). */
export type LogementDestinationDto = {
  id_logement: string
  numero: string
  libelle_zone: string
  libelle_type: string
}

/** Ligne d'inventaire servie (`/inventaires/{id}`, EF-STK-08). */
export type LigneInventaireDto = {
  id_ligne: string
  article_id_article: string
  code_article: string
  designation: string
  code_unite: string
  quantite_theorique: string
  quantite_comptee: string | null
  ecart: string | null
  statut: 'A_COMPTER' | 'COMPTEE' | 'VALIDEE'
  uuid_ajustement: string | null
}

/** Inventaire servi (`/inventaires`) ; `lignes` dans le détail seulement. */
export type InventaireDto = {
  id_inventaire: string
  date_debut: string
  date_fin: string | null
  statut: 'EN_COURS' | 'A_VALIDER' | 'VALIDE'
  magasin_id_magasin: string
  libelle_magasin: string
  nombre_lignes: number
  nombre_comptees: number
  lignes?: LigneInventaireDto[]
}
