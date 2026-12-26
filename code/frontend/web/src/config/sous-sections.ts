/*
  Sous-sections des écrans du poste de pilotage.

  Un écran peut se diviser en sous-sections (Référentiels → Catalogue,
  Magasins, Chantiers & zones…). Ce fichier en est la source unique : les
  onglets de la page, le menu latéral (sous-entrées de l'écran ouvert), le fil
  d'Ariane de l'en-tête et l'adresse (`/referentiels/magasins`) lisent tous
  cette même liste. Ajouter une sous-section se fait donc ici, une seule fois.

  Une sous-section peut exiger des permissions d'API (`permissions`) : elle
  n'apparaît alors qu'aux sessions qui les détiennent toutes (onglet, menu,
  fil d'Ariane). Sans vérificateur fourni, la liste est rendue entière.

  Règles d'adresse :
  - `/<écran>`              → première sous-section (vue par défaut) ;
  - `/<écran>/<id>`         → sous-section demandée ;
  - identifiant inconnu     → première sous-section, jamais une erreur.
*/

import {
  Buildings,
  ChartBar,
  ClipboardText,
  ListChecks,
  DeviceMobile,
  FileArrowUp,
  Gear,
  HardHat,
  type Icon,
  ListMagnifyingGlass,
  Package,
  ShieldCheck,
  SlidersHorizontal,
  Stack,
  TreeStructure,
  UserSwitch,
  UsersThree,
  Warehouse,
} from '@phosphor-icons/react'
import { ecranParId, type IdEcran } from '@/config/navigation'
import { toutesAccordees, type VerifierPermission } from '@/features/auth/calculs/droits-session'
import { tr } from '@/i18n/tr'

export type SousSection = {
  /** Identifiant, aussi segment d'adresse : `/stock/arborescence`. */
  id: string
  libelle: string
  icone?: Icon
  /** Permissions d'API toutes exigées pour voir la sous-section (aucune par défaut). */
  permissions?: readonly string[]
}

const SOUS_SECTIONS: Partial<Record<IdEcran, readonly SousSection[]>> = {
  avancement: [
    { id: 'suivi', libelle: tr('Suivi par logement'), icone: Buildings },
    {
      // File de validation (EF-AVA-06) : réservée à qui peut valider ; la
      // direction et le commercial consultent sans valider (matrice 5.2).
      id: 'a-valider',
      libelle: tr('À valider'),
      icone: ClipboardText,
      permissions: ['api.etapes.valider'],
    },
  ],
  stock: [
    { id: 'articles', libelle: tr('Articles'), icone: Package },
    { id: 'arborescence', libelle: tr('Magasins & familles'), icone: TreeStructure },
    {
      id: 'a-valider',
      libelle: tr('Sorties à valider'),
      icone: ClipboardText,
      permissions: ['api.mouvements.valider'],
    },
    {
      // Matrice 5.2 « Inventaire : valider les écarts et ajuster » : RTC, GST.
      id: 'ecarts',
      libelle: tr('Écarts d’inventaire'),
      icone: ListChecks,
      permissions: ['api.inventaires.lire', 'api.inventaires.valider'],
    },
  ],
  referentiels: [
    { id: 'catalogue', libelle: tr('Catalogue'), icone: Package },
    { id: 'magasins', libelle: tr('Magasins'), icone: Warehouse },
    { id: 'chantiers', libelle: tr('Chantiers & zones'), icone: Buildings },
  ],
  gammes: [
    { id: 'gammes', libelle: tr('Gammes opératoires'), icone: Stack },
    { id: 'corps', libelle: tr("Corps d'état"), icone: HardHat },
  ],
  equipes: [
    {
      id: 'membres',
      libelle: tr('Équipes et membres'),
      icone: UsersThree,
      permissions: ['api.equipes.lire'],
    },
    // Donnée métier : fermée à l'administrateur (cahier § 5.1).
    {
      id: 'affectation',
      libelle: tr('Affectation'),
      icone: UserSwitch,
      permissions: ['api.fiches-route.lire', 'api.avancement.lire'],
    },
  ],
  parametrage: [
    { id: 'parametres', libelle: tr('Paramètres'), icone: SlidersHorizontal },
    { id: 'regles', libelle: tr('Règles de validation'), icone: ShieldCheck },
  ],
  administration: [
    { id: 'comptes', libelle: tr('Comptes utilisateurs'), icone: UsersThree },
    { id: 'droits', libelle: tr('Matrice des droits'), icone: ShieldCheck },
    { id: 'appareils', libelle: tr('Appareils'), icone: DeviceMobile },
    { id: 'reglages', libelle: tr('Réglages'), icone: Gear },
    { id: 'audit', libelle: tr("Journal d'audit"), icone: ListMagnifyingGlass },
    { id: 'import', libelle: tr('Import CSV'), icone: FileArrowUp },
    // EF-DSH-07 : adoption de l'outil, en comptes agrégés (F-15).
    {
      id: 'usage',
      libelle: tr('Usage du pilote'),
      icone: ChartBar,
      permissions: ['api.usage.lire'],
    },
  ],
}

/**
 * Sous-sections d'un écran, dans l'ordre d'affichage (liste vide s'il n'en a
 * pas). Avec `peut`, celles dont une permission manque sont retirées.
 */
export function sousSectionsDe(ecran: IdEcran, peut?: VerifierPermission): readonly SousSection[] {
  const liste = SOUS_SECTIONS[ecran] ?? []
  return peut
    ? liste.filter((sousSection) => toutesAccordees(peut, sousSection.permissions ?? []))
    : liste
}

/**
 * Sous-section désignée par un segment d'adresse : celle demandée si elle
 * existe, sinon la première. `null` si l'écran n'a pas de sous-section.
 */
export function sousSectionActive(
  ecran: IdEcran,
  segment: string | undefined,
  peut?: VerifierPermission,
): SousSection | null {
  const liste = sousSectionsDe(ecran, peut)
  return liste.find((sousSection) => sousSection.id === segment) ?? liste[0] ?? null
}

/** Adresse d'une sous-section ; la première garde l'adresse courte de l'écran. */
export function cheminSousSection(ecran: IdEcran, id: string): string {
  const base = ecranParId(ecran)?.chemin ?? '/'
  const premiere = sousSectionsDe(ecran)[0]
  return premiere?.id === id ? base : `${base}/${id}`
}

/** Écran et segment de sous-section lus dans un chemin (`/stock/arborescence`). */
export function decouperChemin(chemin: string): { base: string; segment: string | undefined } {
  const [, premier = '', second] = chemin.split('/')
  return { base: `/${premier}`, segment: second || undefined }
}
