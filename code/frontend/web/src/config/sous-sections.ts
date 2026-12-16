/*
  Sous-sections des écrans du poste de pilotage.

  Un écran peut se diviser en sous-sections (Référentiels → Catalogue,
  Magasins, Chantiers & zones…). Ce fichier en est la source unique : les
  onglets de la page, le menu latéral (sous-entrées de l'écran ouvert), le fil
  d'Ariane de l'en-tête et l'adresse (`/referentiels/magasins`) lisent tous
  cette même liste. Ajouter une sous-section se fait donc ici, une seule fois.

  Règles d'adresse :
  - `/<écran>`              → première sous-section (vue par défaut) ;
  - `/<écran>/<id>`         → sous-section demandée ;
  - identifiant inconnu     → première sous-section, jamais une erreur.
*/

import {
  Buildings,
  ClipboardText,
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
import { tr } from '@/i18n/tr'

export type SousSection = {
  /** Identifiant, aussi segment d'adresse : `/stock/arborescence`. */
  id: string
  libelle: string
  icone?: Icon
}

const SOUS_SECTIONS: Partial<Record<IdEcran, readonly SousSection[]>> = {
  avancement: [
    { id: 'suivi', libelle: tr('Suivi par logement'), icone: Buildings },
    { id: 'a-valider', libelle: tr('À valider'), icone: ClipboardText },
  ],
  stock: [
    { id: 'articles', libelle: tr('Articles'), icone: Package },
    { id: 'arborescence', libelle: tr('Magasins & familles'), icone: TreeStructure },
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
    { id: 'membres', libelle: tr('Équipes et membres'), icone: UsersThree },
    { id: 'affectation', libelle: tr('Affectation'), icone: UserSwitch },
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
  ],
}

/** Sous-sections d'un écran, dans l'ordre d'affichage (liste vide s'il n'en a pas). */
export function sousSectionsDe(ecran: IdEcran): readonly SousSection[] {
  return SOUS_SECTIONS[ecran] ?? []
}

/**
 * Sous-section désignée par un segment d'adresse : celle demandée si elle
 * existe, sinon la première. `null` si l'écran n'a pas de sous-section.
 */
export function sousSectionActive(ecran: IdEcran, segment: string | undefined): SousSection | null {
  const liste = sousSectionsDe(ecran)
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
