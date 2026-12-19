/*
  Données de démonstration du magasin pilote de Grand-Bassam.

  Un seul magasin (le pilote est mono-magasin), une soixantaine de références
  BTP réparties en familles, avec des seuils et des quantités couvrant les
  quatre niveaux — dont une référence en stock négatif, pour illustrer
  l'anomalie signalée mais non bloquante de la charte.

  Ces données imitent la forme servie par l'API (dto, snake_case) : l'adaptateur
  les renvoie telles quelles, de sorte que passer aux vraies routes ne change
  rien en aval. L'état vit en mémoire le temps de la session : une saisie met à
  jour le stock et l'historique comme le ferait le serveur.
*/

import { calculerNiveauSeuil, type NiveauSeuil } from '@/lib/seuils'
import type { NoeudStock } from '@/features/stock/types'
import type {
  AlerteDto,
  ArticleDto,
  FamilleDto,
  LigneStockDto,
  MagasinDto,
  MouvementStockDto,
  NiveauAlerteDb,
  TypeMouvementDto,
  UniteMesureDto,
} from '@/features/stock/api/dto'

export const ID_MAGASIN_PILOTE = 'MAG-GB-01'

export const MAGASIN_PILOTE: MagasinDto = {
  id_magasin: ID_MAGASIN_PILOTE,
  code: 'GB-CENTRAL',
  libelle: 'Magasin central',
  id_chantier: 'CH-GB',
  libelle_chantier: 'Chantier de Grand-Bassam',
}

export const FAMILLES: FamilleDto[] = [
  { code_categorie: 'GO', libelle: 'Gros œuvre', code_parent: null },
  { code_categorie: 'GO-CIM', libelle: 'Ciment & liants', code_parent: 'GO' },
  { code_categorie: 'GO-ACI', libelle: 'Aciers & treillis', code_parent: 'GO' },
  { code_categorie: 'GO-AGR', libelle: 'Agrégats', code_parent: 'GO' },
  { code_categorie: 'SO', libelle: 'Second œuvre', code_parent: null },
  { code_categorie: 'SO-MAC', libelle: 'Maçonnerie & cloisons', code_parent: 'SO' },
  { code_categorie: 'SO-MEN', libelle: 'Menuiserie', code_parent: 'SO' },
  { code_categorie: 'EL', libelle: 'Électricité', code_parent: null },
  { code_categorie: 'PL', libelle: 'Plomberie', code_parent: null },
  { code_categorie: 'FIN', libelle: 'Finitions', code_parent: null },
  { code_categorie: 'OUT', libelle: 'Outillage & EPI', code_parent: null },
]

export const UNITES: Record<string, UniteMesureDto> = {
  U: { code_unite: 'U', libelle: 'unité', type_unite: 'unite' },
  SAC: { code_unite: 'SAC', libelle: 'sac', type_unite: 'masse' },
  KG: { code_unite: 'KG', libelle: 'kg', type_unite: 'masse' },
  T: { code_unite: 'T', libelle: 'tonne', type_unite: 'masse' },
  M3: { code_unite: 'M3', libelle: 'm³', type_unite: 'volume' },
  M2: { code_unite: 'M2', libelle: 'm²', type_unite: 'surface' },
  ML: { code_unite: 'ML', libelle: 'ml', type_unite: 'longueur' },
  L: { code_unite: 'L', libelle: 'litre', type_unite: 'volume' },
  BTE: { code_unite: 'BTE', libelle: 'boîte', type_unite: 'unite' },
  ROUL: { code_unite: 'ROUL', libelle: 'rouleau', type_unite: 'unite' },
}

export function unite(code: string): UniteMesureDto {
  return UNITES[code] ?? UNITES.U!
}

export const TYPES_MOUVEMENT: TypeMouvementDto[] = [
  {
    code_type_mouvement: 'ENT_RECEPTION',
    libelle: 'Réception',
    sens: 1,
    motif_obligatoire: false,
    destination_obligatoire: false,
  },
  {
    code_type_mouvement: 'SOR_LOGEMENT',
    libelle: 'Sortie vers un logement',
    sens: -1,
    motif_obligatoire: false,
    destination_obligatoire: true,
  },
  {
    code_type_mouvement: 'RET_RETOUR',
    libelle: 'Retour au magasin',
    sens: 1,
    motif_obligatoire: true,
    destination_obligatoire: false,
  },
  {
    code_type_mouvement: 'SOR_PERTE',
    libelle: 'Perte ou casse',
    sens: -1,
    motif_obligatoire: true,
    destination_obligatoire: false,
  },
  // Types réservés au serveur, servis comme lui par `GET /types-mouvement`
  // mais jamais proposés à la saisie (calculs/types-mouvement).
  {
    code_type_mouvement: 'ENT_STOCK_INITIAL',
    libelle: 'Stock de départ',
    sens: 1,
    motif_obligatoire: false,
    destination_obligatoire: false,
  },
  {
    code_type_mouvement: 'AJU_INVENTAIRE_PLUS',
    libelle: "Ajustement d'inventaire (excédent)",
    sens: 1,
    motif_obligatoire: true,
    destination_obligatoire: false,
  },
  {
    code_type_mouvement: 'AJU_INVENTAIRE_MOINS',
    libelle: "Ajustement d'inventaire (manquant)",
    sens: -1,
    motif_obligatoire: true,
    destination_obligatoire: false,
  },
  {
    code_type_mouvement: 'ANN_PLUS',
    libelle: "Annulation d'une sortie",
    sens: 1,
    motif_obligatoire: true,
    destination_obligatoire: false,
  },
  {
    code_type_mouvement: 'ANN_MOINS',
    libelle: "Annulation d'une entrée",
    sens: -1,
    motif_obligatoire: true,
    destination_obligatoire: false,
  },
]

/** Catalogue de référence : désignation, famille (feuille), unité de base. */
const CATALOGUE: ReadonlyArray<{ designation: string; famille: string; unite: string }> = [
  { designation: 'Ciment CPJ 42.5 — sac 50 kg', famille: 'GO-CIM', unite: 'SAC' },
  { designation: 'Ciment CPA 32.5 — sac 50 kg', famille: 'GO-CIM', unite: 'SAC' },
  { designation: 'Chaux hydraulique — sac 25 kg', famille: 'GO-CIM', unite: 'SAC' },
  { designation: 'Plâtre de construction — sac 25 kg', famille: 'GO-CIM', unite: 'SAC' },
  { designation: 'Mortier colle — sac 25 kg', famille: 'GO-CIM', unite: 'SAC' },
  { designation: 'Fer à béton HA 8 mm', famille: 'GO-ACI', unite: 'ML' },
  { designation: 'Fer à béton HA 10 mm', famille: 'GO-ACI', unite: 'ML' },
  { designation: 'Fer à béton HA 12 mm', famille: 'GO-ACI', unite: 'ML' },
  { designation: 'Fer à béton HA 14 mm', famille: 'GO-ACI', unite: 'ML' },
  { designation: 'Treillis soudé ST25', famille: 'GO-ACI', unite: 'M2' },
  { designation: "Fil d'attache recuit", famille: 'GO-ACI', unite: 'KG' },
  { designation: 'Sable de rivière lavé', famille: 'GO-AGR', unite: 'M3' },
  { designation: 'Sable de carrière', famille: 'GO-AGR', unite: 'M3' },
  { designation: 'Gravier 5/15', famille: 'GO-AGR', unite: 'M3' },
  { designation: 'Gravier 15/25', famille: 'GO-AGR', unite: 'M3' },
  { designation: 'Latérite', famille: 'GO-AGR', unite: 'M3' },
  { designation: 'Parpaing creux 15', famille: 'SO-MAC', unite: 'U' },
  { designation: 'Parpaing creux 20', famille: 'SO-MAC', unite: 'U' },
  { designation: 'Brique pleine terre cuite', famille: 'SO-MAC', unite: 'U' },
  { designation: 'Plaque de plâtre BA13', famille: 'SO-MAC', unite: 'U' },
  { designation: 'Rail métallique 48', famille: 'SO-MAC', unite: 'ML' },
  { designation: 'Montant métallique 48', famille: 'SO-MAC', unite: 'ML' },
  { designation: 'Bloc-porte intérieur 83', famille: 'SO-MEN', unite: 'U' },
  { designation: 'Bloc-porte intérieur 73', famille: 'SO-MEN', unite: 'U' },
  { designation: 'Fenêtre aluminium 120x100', famille: 'SO-MEN', unite: 'U' },
  { designation: 'Chevron sapin 63x75', famille: 'SO-MEN', unite: 'ML' },
  { designation: 'Contreplaqué 15 mm', famille: 'SO-MEN', unite: 'M2' },
  { designation: 'Câble U1000 R2V 3G2.5', famille: 'EL', unite: 'ML' },
  { designation: 'Câble U1000 R2V 3G1.5', famille: 'EL', unite: 'ML' },
  { designation: 'Gaine ICTA Ø20', famille: 'EL', unite: 'ML' },
  { designation: 'Interrupteur simple', famille: 'EL', unite: 'U' },
  { designation: 'Prise 2P+T 16 A', famille: 'EL', unite: 'U' },
  { designation: 'Disjoncteur 16 A', famille: 'EL', unite: 'U' },
  { designation: 'Disjoncteur 20 A', famille: 'EL', unite: 'U' },
  { designation: 'Tableau 2 rangées', famille: 'EL', unite: 'U' },
  { designation: 'Boîte de dérivation', famille: 'EL', unite: 'BTE' },
  { designation: 'Tube PVC évacuation Ø100', famille: 'PL', unite: 'ML' },
  { designation: 'Tube PVC évacuation Ø40', famille: 'PL', unite: 'ML' },
  { designation: 'Tube PER Ø16', famille: 'PL', unite: 'ML' },
  { designation: 'Coude PVC 100 — 87°', famille: 'PL', unite: 'U' },
  { designation: 'Siphon de sol', famille: 'PL', unite: 'U' },
  { designation: 'Robinet d’arrêt 1/2"', famille: 'PL', unite: 'U' },
  { designation: 'WC à poser complet', famille: 'PL', unite: 'U' },
  { designation: 'Lavabo céramique', famille: 'PL', unite: 'U' },
  { designation: 'Enduit de façade — sac 25 kg', famille: 'FIN', unite: 'SAC' },
  { designation: 'Peinture acrylique blanche', famille: 'FIN', unite: 'L' },
  { designation: 'Peinture glycéro', famille: 'FIN', unite: 'L' },
  { designation: 'Carrelage grès 60x60', famille: 'FIN', unite: 'M2' },
  { designation: 'Faïence murale 25x40', famille: 'FIN', unite: 'M2' },
  { designation: 'Colle à carrelage — sac 25 kg', famille: 'FIN', unite: 'SAC' },
  { designation: 'Joint de carrelage', famille: 'FIN', unite: 'KG' },
  { designation: 'Rouleau d’étanchéité', famille: 'FIN', unite: 'ROUL' },
  { designation: 'Brouette chantier 100 L', famille: 'OUT', unite: 'U' },
  { designation: 'Truelle langue de chat', famille: 'OUT', unite: 'U' },
  { designation: 'Niveau à bulle 60 cm', famille: 'OUT', unite: 'U' },
  { designation: 'Disque à tronçonner Ø230', famille: 'OUT', unite: 'U' },
  { designation: 'Casque de chantier', famille: 'OUT', unite: 'U' },
  { designation: 'Paire de gants de protection', famille: 'OUT', unite: 'U' },
  { designation: 'Gilet haute visibilité', famille: 'OUT', unite: 'U' },
  { designation: 'Chaussures de sécurité', famille: 'OUT', unite: 'U' },
]

/** Échelle de seuils indicative par unité, pour des données crédibles. */
const ECHELLE_SEUIL: Record<string, { minimal: number; critique: number }> = {
  SAC: { minimal: 80, critique: 30 },
  KG: { minimal: 150, critique: 50 },
  T: { minimal: 20, critique: 6 },
  M3: { minimal: 40, critique: 12 },
  M2: { minimal: 120, critique: 40 },
  ML: { minimal: 300, critique: 100 },
  L: { minimal: 60, critique: 20 },
  U: { minimal: 60, critique: 20 },
  BTE: { minimal: 25, critique: 8 },
  ROUL: { minimal: 18, critique: 5 },
}

function echelle(codeUnite: string): { minimal: number; critique: number } {
  return ECHELLE_SEUIL[codeUnite] ?? ECHELLE_SEUIL.U!
}

/**
 * Bande de niveau d'un article selon son rang dans le catalogue.
 *
 * Corrigé : l'ancienne règle (`index % 7`) mettait un article sur sept en
 * stock négatif (8 sur 60) et un sur sept à vide, ce qui contredisait
 * l'intention annoncée en tête de fichier (« une référence en stock négatif »)
 * et donnait un magasin peu crédible. Répartition retenue sur 60 références :
 * 1 négative, 5 vides, ~10 critiques, ~10 au minimum, le reste plein.
 */
function bandeNiveau(index: number): number {
  if (index === 6) return 6 // l'unique anomalie de stock négatif
  if (index % 12 === 3) return 0 // vide
  if (index % 6 === 1) return 1 // critique
  if (index % 6 === 4) return 2 // minimum
  return 3 + (index % 3) // plein (trois variantes)
}

/** Quantité initiale choisie pour tomber dans un niveau donné (bande 0..6). */
function quantiteInitiale(minimal: number, critique: number, bande: number): number {
  switch (bande) {
    case 0:
      return 0 // vide
    case 6:
      return -Math.round(critique * 0.2) // anomalie : stock négatif
    case 1:
      return Math.round(critique * 0.5) // critique
    case 2:
      return Math.round(critique + (minimal - critique) * 0.4) // mini
    case 3:
      return Math.round(minimal + minimal * 0.6) // plein
    case 4:
      return Math.round(minimal * 2.2) // plein confortable
    default:
      return Math.round(minimal + minimal * 0.1) // plein, juste au-dessus
  }
}

type EnregistrementStock = {
  idSeuil: string
  seuilMinimal: number
  seuilCritique: number
  quantite: number
  dateCalcul: string
}

/** Articles construits une fois, figés pour la session. */
export const ARTICLES: ArticleDto[] = CATALOGUE.map((entree, index) => {
  const numero = String(index + 1).padStart(4, '0')
  return {
    id_article: `ART-${numero}`,
    code: `A${numero}`,
    designation: entree.designation,
    // Valeurs du MPD-3 (`ACHAT`, `PRODUCTION_INTERNE`, `RECUPERATION`) : la
    // plupart des articles sont achetés, quelques-uns produits en atelier.
    origine: index % 9 === 0 ? 'PRODUCTION_INTERNE' : 'ACHAT',
    code_barre: String(6_000_000_000_000 + index * 137),
    actif: true,
    unite_base: unite(entree.unite),
    code_categorie: entree.famille,
    // Aucune photo simulée : seules celles envoyées pendant la session existent.
    photo_maj: null,
  }
})

const DATE_CALCUL = '2026-11-05T08:00:00.000Z'

/** État de stock par article, mutable le temps de la session. */
const stockParArticle = new Map<string, EnregistrementStock>(
  CATALOGUE.map((entree, index) => {
    const numero = String(index + 1).padStart(4, '0')
    const idArticle = `ART-${numero}`
    const { minimal, critique } = echelle(entree.unite)
    const bande = bandeNiveau(index)
    return [
      idArticle,
      {
        idSeuil: `SEU-${numero}`,
        seuilMinimal: minimal,
        seuilCritique: critique,
        quantite: quantiteInitiale(minimal, critique, bande),
        dateCalcul: DATE_CALCUL,
      },
    ]
  }),
)

/** Mouvements, du plus récent au plus ancien, alimentés par les saisies. */
const mouvements: MouvementStockDto[] = []
let compteurMouvement = 0

const NIVEAU_VERS_DB: Record<NiveauSeuil, NiveauAlerteDb> = {
  vide: 'VIDE',
  critique: 'CRITIQUE',
  mini: 'MINIMAL',
  plein: 'NORMAL',
}

/**
 * Niveau servi par le serveur, calculé avec la même règle que la jauge et la
 * correspondance croisée des seuils (seuilMini ← critique, seuilConfort ←
 * minimal).
 */
function niveauDb(enregistrement: EnregistrementStock): NiveauAlerteDb {
  const niveau = calculerNiveauSeuil({
    valeur: enregistrement.quantite,
    seuilMini: enregistrement.seuilCritique,
    seuilConfort: enregistrement.seuilMinimal,
  })
  return NIVEAU_VERS_DB[niveau]
}

function libelleFamille(codeFamille: string): string {
  return FAMILLES.find((famille) => famille.code_categorie === codeFamille)?.libelle ?? codeFamille
}

/** Lignes de stock du magasin (jointure article + seuil + état courant). */
export function construireLignesStock(): LigneStockDto[] {
  return ARTICLES.map((article) => {
    const etat = stockParArticle.get(article.id_article)
    const enregistrement: EnregistrementStock = etat ?? {
      idSeuil: `SEU-${article.id_article}`,
      seuilMinimal: 0,
      seuilCritique: 0,
      quantite: 0,
      dateCalcul: DATE_CALCUL,
    }
    return {
      article,
      libelle_famille: article.code_categorie ? libelleFamille(article.code_categorie) : '',
      seuil: {
        id_seuil: enregistrement.idSeuil,
        seuil_minimal: enregistrement.seuilMinimal.toFixed(3),
        seuil_critique: enregistrement.seuilCritique.toFixed(3),
        actif: true,
      },
      stock: {
        quantite: enregistrement.quantite.toFixed(3),
        date_calcul: enregistrement.dateCalcul,
        niveau_alerte: niveauDb(enregistrement),
      },
    }
  })
}

export function listerMouvementsArticle(idArticle: string): MouvementStockDto[] {
  return mouvements.filter((mouvement) => mouvement.article_id_article === idArticle)
}

/**
 * Derniers mouvements enregistrés, tous articles confondus, du plus récent au
 * plus ancien. Sert la vue de pilotage du stock (EF-DSH-04) : le tableau de
 * bord montre l'activité du magasin, pas l'historique d'un seul article.
 */
export function listerMouvementsRecents(limite: number): MouvementStockDto[] {
  return [...mouvements]
    .sort((a, b) => b.date_operation.localeCompare(a.date_operation))
    .slice(0, Math.max(0, limite))
}

export type EntreeMouvementMock = {
  uuid: string | null
  article_id_article: string
  magasin_id_magasin: string
  type_mouvement_code_type_mouvement: string
  quantite_saisie: string
  logement_id_logement?: string | null
  reference_externe?: string | null
  motif?: string | null
}

/** Auteur d'une écriture simulée : le compte de la session. */
export type AuteurMock = { id: string; nom: string }

/** Refus simulé, au format d'erreur du serveur ({ motif, message, details }). */
export type RefusMock = {
  ok: false
  statut: number
  corps: { motif: string; message: string; details?: Record<string, string[]> }
}

export type ResultatMouvementMock =
  { ok: true; mouvement: MouvementStockDto; cree: boolean } | RefusMock

function refus(statut: number, motif: string, message: string, champ?: string): RefusMock {
  return {
    ok: false,
    statut,
    corps: { motif, message, ...(champ ? { details: { [champ]: [message] } } : {}) },
  }
}

/**
 * Règle de validation de la démonstration serveur (R-003) : une sortie vers un
 * logement au-delà de 100 unités attend une décision (RG-S6), sans être bloquée.
 */
const SEUIL_SORTIE_A_VALIDER = 100
const STATUTS_EN_ATTENTE: ReadonlySet<string> = new Set(['A_VALIDER', 'EN_ALERTE'])

function typeMouvement(code: string): TypeMouvementDto | undefined {
  return TYPES_MOUVEMENT.find((candidat) => candidat.code_type_mouvement === code)
}

/** Applique l'effet d'un mouvement sur le stock courant de l'article. */
function deplacerStock(idArticle: string, sens: number, quantite: number): void {
  const etat = stockParArticle.get(idArticle)
  if (etat) {
    etat.quantite = etat.quantite + (sens >= 0 ? quantite : -quantite)
    etat.dateCalcul = new Date().toISOString()
  }
}

/** Remplace un mouvement du journal par sa version mise à jour (décision, annulation). */
function remplacer(mouvement: MouvementStockDto): void {
  const index = mouvements.findIndex((candidat) => candidat.uuid === mouvement.uuid)
  if (index >= 0) {
    mouvements[index] = mouvement
  }
}

function nouvelIdentifiant(): string {
  compteurMouvement += 1
  return `MVT-${String(compteurMouvement).padStart(5, '0')}`
}

/**
 * Sortie en attente de décision au démarrage, comme dans la démonstration du
 * serveur : saisie par le magasinier, elle est déjà effective (le stock
 * affiché en tient compte) et attend un valideur.
 */
mouvements.push({
  uuid: 'MVT-DEMO-A-VALIDER',
  article_id_article: 'ART-0009',
  magasin_id_magasin: ID_MAGASIN_PILOTE,
  logement_id_logement: null,
  type_mouvement_code_type_mouvement: 'SOR_LOGEMENT',
  sens: -1,
  quantite_saisie: '120.000',
  quantite_base: '120.000',
  date_operation: DATE_CALCUL,
  horodatage_serveur: DATE_CALCUL,
  statut_validation: 'A_VALIDER',
  reference_externe: null,
  utilisateur_id_utilisateur: 'USR-MAGASINIER',
  nom_auteur: 'Magasinier (démonstration)',
  motif: null,
  mouvement_annule_uuid: null,
  derive_horloge: false,
})

/**
 * Enregistre un mouvement, idempotent sur `uuid` comme le serveur : un renvoi
 * identique rend le mouvement déjà inscrit (200), un même `uuid` avec un autre
 * contenu est refusé (409 UUID_DEJA_UTILISE).
 */
export function appliquerMouvement(
  entree: EntreeMouvementMock,
  auteur: AuteurMock,
): ResultatMouvementMock {
  const type = typeMouvement(entree.type_mouvement_code_type_mouvement)
  const quantite = Number.parseFloat(entree.quantite_saisie) || 0
  const deja = entree.uuid
    ? mouvements.find((mouvement) => mouvement.uuid === entree.uuid)
    : undefined
  if (deja) {
    const identique =
      deja.article_id_article === entree.article_id_article &&
      deja.type_mouvement_code_type_mouvement === entree.type_mouvement_code_type_mouvement &&
      Number.parseFloat(deja.quantite_saisie) === quantite
    return identique
      ? { ok: true, mouvement: deja, cree: false }
      : refus(409, 'UUID_DEJA_UTILISE', 'Cet identifiant a déjà servi pour un autre mouvement.')
  }
  const sens = type?.sens ?? 1
  deplacerStock(entree.article_id_article, sens, quantite)
  const horodatage = new Date().toISOString()
  const aValider =
    entree.type_mouvement_code_type_mouvement === 'SOR_LOGEMENT' &&
    quantite > SEUIL_SORTIE_A_VALIDER
  const mouvement: MouvementStockDto = {
    uuid: entree.uuid ?? nouvelIdentifiant(),
    article_id_article: entree.article_id_article,
    magasin_id_magasin: entree.magasin_id_magasin,
    logement_id_logement: entree.logement_id_logement ?? null,
    type_mouvement_code_type_mouvement: entree.type_mouvement_code_type_mouvement,
    sens,
    quantite_saisie: quantite.toFixed(3),
    quantite_base: quantite.toFixed(3),
    date_operation: horodatage,
    horodatage_serveur: horodatage,
    // Statut servi, comme le serveur le dérive : « valide » sans règle déclenchée.
    statut_validation: aValider ? 'A_VALIDER' : 'VALIDE',
    reference_externe: entree.reference_externe ?? null,
    utilisateur_id_utilisateur: auteur.id,
    nom_auteur: auteur.nom,
    motif: entree.motif ?? null,
    mouvement_annule_uuid: null,
    derive_horloge: false,
  }
  mouvements.unshift(mouvement)
  return { ok: true, mouvement, cree: true }
}

/** Sorties en attente de décision, les plus anciennes d'abord (EF-STK-09). */
export function listerMouvementsAValider(): MouvementStockDto[] {
  return mouvements
    .filter((mouvement) => STATUTS_EN_ATTENTE.has(mouvement.statut_validation))
    .sort((a, b) => a.date_operation.localeCompare(b.date_operation))
}

/** Décision sur une sortie, avec les refus du serveur (services/validation.py). */
export function deciderMouvementMock(
  uuid: string,
  decision: string,
  motif: string | null,
  idValideur: string,
): ResultatMouvementMock {
  const mouvement = mouvements.find((candidat) => candidat.uuid === uuid)
  if (!mouvement) {
    return refus(404, 'INTROUVABLE', 'Ce mouvement est introuvable.')
  }
  if (!STATUTS_EN_ATTENTE.has(mouvement.statut_validation)) {
    return refus(409, 'DECISION_IMPOSSIBLE', "Ce mouvement n'attend pas de décision.")
  }
  if (mouvement.utilisateur_id_utilisateur === idValideur) {
    return refus(
      403,
      'SEPARATION_DES_TACHES',
      'Vous avez saisi ce mouvement : une autre personne doit le valider.',
    )
  }
  const refuse = decision === 'REFUSE'
  if (refuse && !motif?.trim()) {
    return refus(400, 'DONNEES_INVALIDES', 'Indiquez le motif du refus.', 'motif')
  }
  const decide: MouvementStockDto = {
    ...mouvement,
    statut_validation: refuse ? 'REJETE' : 'VALIDE',
  }
  remplacer(decide)
  return { ok: true, mouvement: decide, cree: false }
}

/**
 * Annulation par contre-mouvement (services/annulation.py) : le mouvement
 * inverse compense l'original, qui passe « annulé » ; rien ne s'efface.
 */
export function annulerMouvementMock(
  uuid: string,
  motif: string,
  auteur: AuteurMock,
): ResultatMouvementMock {
  const origine = mouvements.find((candidat) => candidat.uuid === uuid)
  if (!origine) {
    return refus(404, 'INTROUVABLE', 'Ce mouvement est introuvable.')
  }
  if (!motif.trim()) {
    return refus(400, 'DONNEES_INVALIDES', 'Ce champ est obligatoire.', 'motif')
  }
  if (origine.mouvement_annule_uuid) {
    return refus(409, 'CONTRE_MOUVEMENT', 'Un contre-mouvement ne peut pas être annulé.')
  }
  if (origine.statut_validation === 'ANNULE') {
    return refus(409, 'DEJA_ANNULE', 'Ce mouvement a déjà été annulé.')
  }
  const sens = origine.sens < 0 ? 1 : -1
  const quantite = Number.parseFloat(origine.quantite_saisie) || 0
  deplacerStock(origine.article_id_article, sens, quantite)
  const horodatage = new Date().toISOString()
  const contre: MouvementStockDto = {
    ...origine,
    uuid: nouvelIdentifiant(),
    type_mouvement_code_type_mouvement: sens > 0 ? 'ANN_PLUS' : 'ANN_MOINS',
    sens,
    date_operation: horodatage,
    horodatage_serveur: horodatage,
    statut_validation: 'VALIDE',
    utilisateur_id_utilisateur: auteur.id,
    nom_auteur: auteur.nom,
    motif: motif.trim(),
    mouvement_annule_uuid: origine.uuid,
    derive_horloge: false,
  }
  remplacer({ ...origine, statut_validation: 'ANNULE' })
  mouvements.unshift(contre)
  return { ok: true, mouvement: contre, cree: true }
}

/**
 * Alertes ouvertes, déduites du stock courant comme le serveur les émet :
 * quantité négative, sous le seuil critique (vide compris), sous le seuil
 * minimal ; plus une alerte par sortie restée sans décision au-delà du délai.
 */
export function listerAlertesMock(): AlerteDto[] {
  const alertes: AlerteDto[] = []
  for (const ligne of construireLignesStock()) {
    const quantite = Number.parseFloat(ligne.stock.quantite)
    const niveau = ligne.stock.niveau_alerte
    const type: AlerteDto['type_alerte'] | null =
      quantite < 0
        ? 'STOCK_NEGATIF'
        : niveau === 'CRITIQUE' || niveau === 'VIDE'
          ? 'SEUIL_CRITIQUE'
          : niveau === 'MINIMAL'
            ? 'SEUIL_MINIMAL'
            : null
    if (type) {
      alertes.push({
        id_alerte: `ALR-${ligne.article.id_article}`,
        type_alerte: type,
        niveau,
        message: `${ligne.article.designation} : ${ligne.stock.quantite}`,
        date_emission: ligne.stock.date_calcul,
        statut: 'OUVERTE',
        article_id_article: ligne.article.id_article,
        magasin_id_magasin: ID_MAGASIN_PILOTE,
        designation: ligne.article.designation,
      })
    }
  }
  for (const mouvement of mouvements) {
    if (mouvement.statut_validation === 'EN_ALERTE') {
      const article = ARTICLES.find(
        (candidat) => candidat.id_article === mouvement.article_id_article,
      )
      alertes.push({
        id_alerte: `ALR-${mouvement.uuid}`,
        type_alerte: 'VALIDATION_EN_RETARD',
        niveau: 'NORMAL',
        message: 'Sortie sans décision dans le délai.',
        date_emission: mouvement.date_operation,
        statut: 'OUVERTE',
        article_id_article: mouvement.article_id_article,
        magasin_id_magasin: mouvement.magasin_id_magasin,
        designation: article?.designation ?? mouvement.article_id_article,
      })
    }
  }
  return alertes
}

export function definirSeuilsMock(
  idArticle: string,
  seuilMinimal: number,
  seuilCritique: number,
): void {
  const etat = stockParArticle.get(idArticle)
  if (etat) {
    etat.seuilMinimal = seuilMinimal
    etat.seuilCritique = seuilCritique
    etat.dateCalcul = new Date().toISOString()
  }
}

/** Arborescence chantier → magasin + familles (hiérarchie des catégories). */
export function construireArborescence(): NoeudStock[] {
  const lignes = construireLignesStock()
  const compteParFamille = new Map<string, number>()
  for (const ligne of lignes) {
    const code = ligne.article.code_categorie ?? ''
    compteParFamille.set(code, (compteParFamille.get(code) ?? 0) + 1)
  }

  function noeudFamille(famille: FamilleDto): NoeudStock {
    const enfants = FAMILLES.filter((f) => f.code_parent === famille.code_categorie).map(
      noeudFamille,
    )
    const propre = compteParFamille.get(famille.code_categorie) ?? 0
    const total = enfants.reduce((somme, enfant) => somme + (enfant.nombreArticles ?? 0), propre)
    return {
      id: `fam-${famille.code_categorie}`,
      libelle: famille.libelle,
      type: 'famille',
      nombreArticles: total,
      enfants,
    }
  }

  const famillesRacines = FAMILLES.filter((famille) => famille.code_parent === null).map(
    noeudFamille,
  )

  return [
    {
      id: `ch-${MAGASIN_PILOTE.id_chantier}`,
      libelle: MAGASIN_PILOTE.libelle_chantier,
      type: 'chantier',
      enfants: [
        {
          id: `mag-${MAGASIN_PILOTE.id_magasin}`,
          libelle: MAGASIN_PILOTE.libelle,
          type: 'magasin',
          nombreArticles: lignes.length,
          enfants: famillesRacines,
        },
      ],
    },
  ]
}
