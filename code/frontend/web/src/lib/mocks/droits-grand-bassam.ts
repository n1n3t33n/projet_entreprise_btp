/*
  Données de démonstration du domaine « accès et droits ».

  Elles imitent les tables `role`, `permission` et `droit_accorde` de CL-1 :
  une permission de consultation par écran, et une matrice initiale conforme
  au tableau des profils du cahier des charges. Cette matrice est un POINT DE
  DÉPART modifiable, pas une règle figée : l'administrateur la change depuis
  l'écran « Comptes et matrice des droits », et la modification vit en mémoire
  le temps de la session, comme le reste des données simulées.

  Justification de la matrice initiale (cahier des charges, tableau des
  profils) :
  - ADM « Créer les comptes, attribuer les rôles… Pas d'accès aux données
    métier » → administration, référentiels (administrateur fonctionnel au sens
    d'UC-3) et synchronisation.
  - DIR « Voir l'avancement et le stock, sans modifier » → tableau de bord,
    avancement, stock, journal d'exécution (EF-DSH-03 cite DIR parmi les
    profils, et le journal est en lecture seule par nature : RG-A5).
  - RTC « Définir les gammes, affecter, valider, suivre les retards » → les
    écrans de pilotage, les référentiels, les gammes (EF-REF-05/09, RTC seul),
    les équipes et l'affectation (EF-REF-06 : « affecter ») et le paramétrage
    (EF-REF-07/08, partagé avec l'administrateur).
  - ADM « paramétrer le chantier, définir les règles de validation » → le
    paramétrage (EF-REF-07/08), en plus de l'administration et des
    référentiels. Pas les gammes, qui relèvent du seul responsable technique.
  - COM « Connaître l'avancement simplifié d'un logement » → avancement.
  - ACQ « Phase 2 : voir l'avancement de son logement, en lecture seule » →
    espace acquéreur.
*/

import { PERMISSIONS_API_PAR_ROLE } from '@/lib/mocks/permissions-api-grand-bassam'
import type { DroitAccordeDto, PermissionDto, RoleDto } from '@/features/admin/api/dto'
import type { DroitEffectifDto } from '@/features/auth/api/dto'
import { ECRANS } from '@/config/navigation'

/**
 * Les neuf rôles du serveur, codes en majuscules comme `role.code_role`
 * (MPD-1). Les rôles de terrain n'ont aucun écran du poste de pilotage.
 */
const ROLES: RoleDto[] = [
  { code_role: 'DIRECTION', libelle: 'Direction', systeme: false, actif: true },
  { code_role: 'ADMINISTRATEUR', libelle: 'Administrateur', systeme: true, actif: true },
  { code_role: 'COMMERCIAL', libelle: 'Commercial', systeme: false, actif: true },
  {
    code_role: 'RESPONSABLE_TECHNIQUE',
    libelle: 'Responsable technique',
    systeme: false,
    actif: true,
  },
  { code_role: 'ACQUEREUR', libelle: 'Acquéreur', systeme: false, actif: true },
  { code_role: 'CHEF_CHANTIER', libelle: 'Chef de chantier', systeme: false, actif: true },
  {
    code_role: 'GESTIONNAIRE_STOCK',
    libelle: 'Gestionnaire de stock',
    systeme: false,
    actif: true,
  },
  { code_role: 'MAGASINIER', libelle: 'Magasinier', systeme: false, actif: true },
  { code_role: 'TECHNICIEN', libelle: 'Technicien', systeme: false, actif: true },
]

/** Une permission de lecture par écran : `ecran.<id>.lire`. */
const PERMISSIONS: PermissionDto[] = ECRANS.map((ecran) => ({
  code_permission: `ecran.${ecran.id}.lire`,
  module: 'ecran',
  ressource: ecran.id,
  // Littéral du modèle : MPD-1 contraint `permission.action ∈ {LIRE, CREER,
  // MODIFIER, …}` et CL-1 type l'attribut comme une énumération `Action`.
  action: 'LIRE',
  libelle: `Consulter l'écran « ${ecran.libelle} »`,
}))

const MATRICE_INITIALE: Record<string, string[]> = {
  DIRECTION: ['tableau-de-bord', 'avancement', 'journal', 'stock'],
  // Son tableau de bord ne montre que les accès (arbitrage du 2026-12-20).
  ADMINISTRATEUR: [
    'tableau-de-bord',
    'referentiels',
    'parametrage',
    'administration',
    'synchronisation',
    // Composition des équipes (EF-REF-06), sans l'onglet Affectation.
    'equipes',
  ],
  COMMERCIAL: ['avancement'],
  // Le chef de chantier compose les équipes sur le poste de pilotage.
  CHEF_CHANTIER: ['equipes'],
  RESPONSABLE_TECHNIQUE: [
    'tableau-de-bord',
    'avancement',
    'journal',
    'stock',
    'referentiels',
    'gammes',
    'equipes',
    'parametrage',
    'synchronisation',
  ],
  ACQUEREUR: ['espace-acquereur'],
}

/** Droits accordés, modifiés sur place par l'écran d'administration. */
let droits: DroitAccordeDto[] = Object.entries(MATRICE_INITIALE).flatMap(([codeRole, ecrans]) =>
  ecrans.map((idEcran) => ({
    role_code_role: codeRole,
    permission_code_permission: `ecran.${idEcran}.lire`,
    portee: 'GLOBALE',
  })),
)

/**
 * Droit sans lequel la matrice deviendrait définitivement non modifiable.
 * Le serveur le rétablit si une requête tente de le retirer : le garde-fou ne
 * repose pas seulement sur la case désactivée à l'écran.
 */
const DROIT_OBLIGATOIRE: DroitAccordeDto = {
  role_code_role: 'ADMINISTRATEUR',
  permission_code_permission: 'ecran.administration.lire',
  portee: 'GLOBALE',
}

export function listerRoles(): RoleDto[] {
  return ROLES
}

export function listerPermissions(): PermissionDto[] {
  return PERMISSIONS
}

export function listerDroits(): DroitAccordeDto[] {
  return droits
}

/** Remplace la matrice complète, en garantissant le droit obligatoire. */
export function remplacerDroits(corps: Record<string, unknown>): DroitAccordeDto[] {
  const recus = Array.isArray(corps.droits) ? corps.droits : []
  const codesPermissions = new Set(PERMISSIONS.map((p) => p.code_permission))
  const codesRoles = new Set(ROLES.map((r) => r.code_role))

  const retenus: DroitAccordeDto[] = []
  const vus = new Set<string>()

  for (const brut of recus) {
    if (!brut || typeof brut !== 'object') {
      continue
    }
    const entree = brut as Record<string, unknown>
    const codeRole = typeof entree.role_code_role === 'string' ? entree.role_code_role : ''
    const codePermission =
      typeof entree.permission_code_permission === 'string' ? entree.permission_code_permission : ''
    // On ignore les lignes inconnues plutôt que de rejeter tout l'envoi.
    if (!codesRoles.has(codeRole) || !codesPermissions.has(codePermission)) {
      continue
    }
    const identifiant = `${codeRole}::${codePermission}`
    if (vus.has(identifiant)) {
      continue
    }
    vus.add(identifiant)
    retenus.push({
      role_code_role: codeRole,
      permission_code_permission: codePermission,
      portee: typeof entree.portee === 'string' ? entree.portee : 'GLOBALE',
    })
  }

  const cleObligatoire = `${DROIT_OBLIGATOIRE.role_code_role}::${DROIT_OBLIGATOIRE.permission_code_permission}`
  if (!vus.has(cleObligatoire)) {
    retenus.push(DROIT_OBLIGATOIRE)
  }

  droits = retenus
  return droits
}

/**
 * Droits effectifs d'un rôle, tels que la connexion et `/auth/moi` les servent ;
 * aucun pour un compte sans rôle (membre sans accès).
 */
export function droitsEffectifs(codeRole: string | null): DroitEffectifDto[] {
  if (codeRole === null) {
    return []
  }
  const ecrans = droits
    .filter((droit) => droit.role_code_role === codeRole)
    .flatMap((droit) => {
      const permission = PERMISSIONS.find(
        (p) => p.code_permission === droit.permission_code_permission,
      )
      return permission ? [{ ...permission, portee: droit.portee }] : []
    })
  const api = (PERMISSIONS_API_PAR_ROLE[codeRole] ?? []).map((code) => {
    const [module = 'api', ressource = '', action = ''] = code.split('.')
    return {
      code_permission: code,
      module,
      ressource,
      action: action.toUpperCase(),
      portee: 'GLOBALE',
    }
  })
  return [...ecrans, ...api].map(({ code_permission, module, ressource, action, portee }) => ({
    code_permission,
    module,
    ressource,
    action,
    portee,
  }))
}
