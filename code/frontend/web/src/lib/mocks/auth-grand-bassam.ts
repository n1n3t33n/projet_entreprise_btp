/*
  Données de démonstration des comptes et de la connexion (CL-1 `Utilisateur`,
  `AffectationRole`, `Perimetre`).

  Cinq comptes nominatifs, un par rôle du poste de pilotage, et un compte de
  terrain (magasinier) qui montre qu'un rôle du mobile n'ouvre pas de session
  ici ; chacun est rattaché à un périmètre (EF-AUT-02). Codes de rôle en
  majuscules, comme le serveur. La connexion applique le verrouillage temporaire
  après échecs répétés exigé par EF-AUT-04.

  SÉCURITÉ : ce fichier compare un mot de passe en clair, ce qu'un vrai serveur
  ne fait jamais — le cahier des charges impose des mots de passe hachés et une
  limitation des tentatives côté serveur. Il s'agit d'un jeu d'essai local,
  servi uniquement quand la simulation est active (import différé : absent de
  la version de production). Le mot de passe, commun aux cinq comptes, est
  propre à la simulation : il n'ouvre aucun serveur, et le mot de passe du
  serveur de démonstration n'est écrit nulle part dans le dépôt.
*/

import type {
  AcquereurARattacherDto,
  EchecConnexionDto,
  PerimetreDto,
  ProfilDto,
  SessionDto,
  UtilisateurDto,
} from '@/features/auth/api/dto'
import type { ErreurApiDto } from '@/lib/api/erreurs'
import { droitsEffectifs } from '@/lib/mocks/droits-grand-bassam'

/** Mot de passe unique des comptes simulés (sans valeur hors simulation). */
export const MOT_DE_PASSE_DEMONSTRATION = 'Simulation-Grand-Bassam'

/** Nombre d'échecs tolérés avant verrouillage, et durée du verrou (EF-AUT-04). */
const ECHECS_AVANT_VERROU = 5
const DUREE_VERROU_SECONDES = 60

const PERIMETRES: PerimetreDto[] = [
  { id_perimetre: 'PER-PROG', libelle: 'Tout le programme' },
  { id_perimetre: 'PER-CH-GB', libelle: 'Chantier de Grand-Bassam' },
  { id_perimetre: 'PER-MAG-GB', libelle: 'Magasin central de Grand-Bassam' },
]

const COMPTES: UtilisateurDto[] = [
  {
    id_utilisateur: 'USR-001',
    identifiant: 'a.kouassi',
    nom: 'Kouassi',
    prenom: 'Affoué',
    fonction: 'Associée, direction générale',
    statut: 'ACTIF',
    date_creation: '2026-09-01',
    role_code_role: 'DIRECTION',
    perimetre_id_perimetre: 'PER-PROG',
    libelle_perimetre: 'Tout le programme',
  },
  {
    id_utilisateur: 'USR-002',
    identifiant: 'y.bamba',
    nom: 'Bamba',
    prenom: 'Yacouba',
    fonction: 'Administrateur du système',
    statut: 'ACTIF',
    date_creation: '2026-09-01',
    role_code_role: 'ADMINISTRATEUR',
    perimetre_id_perimetre: 'PER-PROG',
    libelle_perimetre: 'Tout le programme',
  },
  {
    id_utilisateur: 'USR-003',
    identifiant: 'k.n-guessan',
    nom: "N'Guessan",
    prenom: 'Koffi',
    fonction: 'Conducteur de travaux',
    statut: 'ACTIF',
    date_creation: '2026-09-05',
    role_code_role: 'RESPONSABLE_TECHNIQUE',
    perimetre_id_perimetre: 'PER-CH-GB',
    libelle_perimetre: 'Chantier de Grand-Bassam',
  },
  {
    id_utilisateur: 'USR-004',
    identifiant: 's.traore',
    nom: 'Traoré',
    prenom: 'Salimata',
    fonction: 'Chargée de clientèle',
    statut: 'ACTIF',
    date_creation: '2026-09-12',
    role_code_role: 'COMMERCIAL',
    perimetre_id_perimetre: 'PER-CH-GB',
    libelle_perimetre: 'Chantier de Grand-Bassam',
  },
  {
    id_utilisateur: 'USR-005',
    identifiant: 'm.diallo',
    nom: 'Diallo',
    prenom: 'Mariam',
    fonction: 'Acquéreuse',
    statut: 'ACTIF',
    date_creation: '2026-10-02',
    role_code_role: 'ACQUEREUR',
    // Comme sur le serveur : périmètre du chantier ; le logement vient de
    // l'acquéreur rattaché (Q-AY, I-20).
    perimetre_id_perimetre: 'PER-CH-GB',
    libelle_perimetre: 'Chantier de Grand-Bassam',
    acquereur_id_acquereur: 'ACQ-A01',
  },
  {
    id_utilisateur: 'USR-006',
    identifiant: 'magasinier',
    nom: 'Koné',
    prenom: 'Mamadou',
    fonction: 'Magasinier',
    statut: 'ACTIF',
    date_creation: '2026-09-05',
    role_code_role: 'MAGASINIER',
    perimetre_id_perimetre: 'PER-MAG-GB',
    libelle_perimetre: 'Magasin central de Grand-Bassam',
  },
  {
    id_utilisateur: 'USR-007',
    identifiant: 'chef',
    nom: 'Traoré',
    prenom: 'Mamadou',
    fonction: 'Chef de chantier',
    statut: 'ACTIF',
    date_creation: '2026-09-01',
    role_code_role: 'CHEF_CHANTIER',
    perimetre_id_perimetre: 'PER-CH-GB',
    libelle_perimetre: 'Chantier de Grand-Bassam',
  },
]

/** Tentatives échouées par identifiant, pour le verrouillage temporaire. */
const tentatives = new Map<string, { echecs: number; verrouJusqua: number }>()

let compteurId = COMPTES.length

export function listerPerimetres(): PerimetreDto[] {
  return PERIMETRES
}

export function listerComptes(): UtilisateurDto[] {
  return COMPTES
}

function libellePerimetre(id: string): string {
  return PERIMETRES.find((p) => p.id_perimetre === id)?.libelle ?? ''
}

function texte(valeur: unknown): string {
  return typeof valeur === 'string' ? valeur : ''
}

export type ResultatConnexion =
  { ok: true; session: SessionDto } | { ok: false; statut: number; echec: EchecConnexionDto }

/** Vérifie les identifiants et applique le verrouillage temporaire. */
export function tenterConnexion(corps: Record<string, unknown>): ResultatConnexion {
  const identifiant = texte(corps.identifiant).trim().toLowerCase()
  const motDePasse = texte(corps.mot_de_passe)
  const maintenant = Date.now()
  const suivi = tentatives.get(identifiant) ?? { echecs: 0, verrouJusqua: 0 }

  if (suivi.verrouJusqua > maintenant) {
    return {
      ok: false,
      statut: 429,
      echec: {
        motif: 'VERROUILLE',
        message: 'Trop de tentatives. Le compte est temporairement verrouillé.',
        secondes_restantes: Math.ceil((suivi.verrouJusqua - maintenant) / 1000),
      },
    }
  }

  const compte = COMPTES.find((c) => c.identifiant.toLowerCase() === identifiant)

  if (!compte || motDePasse !== MOT_DE_PASSE_DEMONSTRATION) {
    suivi.echecs += 1

    if (suivi.echecs >= ECHECS_AVANT_VERROU) {
      // Le verrou est annoncé dès la tentative qui le déclenche : laisser
      // l'utilisateur croire à une simple erreur de saisie, puis le bloquer
      // sans explication, serait incompréhensible.
      suivi.echecs = 0
      suivi.verrouJusqua = maintenant + DUREE_VERROU_SECONDES * 1000
      tentatives.set(identifiant, suivi)
      return {
        ok: false,
        statut: 429,
        echec: {
          motif: 'VERROUILLE',
          message: 'Trop de tentatives. Le compte est temporairement verrouillé.',
          secondes_restantes: DUREE_VERROU_SECONDES,
        },
      }
    }

    tentatives.set(identifiant, suivi)
    // Même message qu'un identifiant inconnu : ne pas révéler quels comptes existent.
    return {
      ok: false,
      statut: 401,
      echec: { motif: 'IDENTIFIANTS', message: 'Identifiant ou mot de passe incorrect.' },
    }
  }

  if (compte.statut !== 'ACTIF') {
    return {
      ok: false,
      statut: 403,
      echec: {
        motif: 'COMPTE_INACTIF',
        message: 'Ce compte est désactivé. Contactez un administrateur.',
      },
    }
  }

  tentatives.delete(identifiant)
  return {
    ok: true,
    session: {
      jeton: `JETON-${compte.id_utilisateur}-${maintenant}`,
      utilisateur: compte,
      droits: droitsEffectifs(compte.role_code_role),
    },
  }
}

/** Longueur minimale exigée par le serveur (MinimumLengthValidator). */
const LONGUEUR_MIN_MOT_DE_PASSE = 12

/**
 * Contrôle du mot de passe saisi par l'administrateur, comme le serveur :
 * obligatoire à la création, assez long quand il est fourni. Le mot de passe
 * n'est jamais conservé par la simulation.
 */
export function refusMotDePasse(
  corps: Record<string, unknown>,
  creation: boolean,
): ErreurApiDto | null {
  const motDePasse = texte(corps.mot_de_passe)
  let raison: string | null = null
  if (creation && motDePasse === '') {
    raison = 'Saisissez un mot de passe initial.'
  } else if (motDePasse !== '' && motDePasse.length < LONGUEUR_MIN_MOT_DE_PASSE) {
    raison = `Ce mot de passe est trop court. Il doit contenir au minimum ${LONGUEUR_MIN_MOT_DE_PASSE} caractères.`
  }
  return raison
    ? {
        motif: 'DONNEES_INVALIDES',
        message: 'Certaines informations sont manquantes ou incorrectes.',
        details: { mot_de_passe: [raison] },
      }
    : null
}

/** Profil du compte qui porte ce jeton de démonstration, ou `undefined`. */
export function profilMock(entete: string): ProfilDto | undefined {
  const correspondance = /^Bearer JETON-(.+)-\d+$/.exec(entete)
  const compte = COMPTES.find((c) => c.id_utilisateur === correspondance?.[1])
  return compte
    ? { utilisateur: compte, droits: droitsEffectifs(compte.role_code_role) }
    : undefined
}

/** Acquéreurs du programme simulé : Mariam Diallo (A01) a un compte ; B02 est libre. */
const ACQUEREURS = [
  { id_acquereur: 'ACQ-A01', nom: 'Diallo', prenom: 'Mariam', numero_logement: 'A01' },
  { id_acquereur: 'ACQ-B02', nom: 'Traoré', prenom: 'Awa', numero_logement: 'B02' },
]

function acquereurSaisi(corps: Record<string, unknown>): string | null {
  const id = corps.acquereur_id_acquereur
  return typeof id === 'string' && id !== '' ? id : null
}

/** `GET /auth/acquereurs` : chaque acquéreur avec le compte qui lui est rattaché. */
export function listerAcquereursMock(): AcquereurARattacherDto[] {
  return ACQUEREURS.map((acquereur) => ({
    ...acquereur,
    id_compte:
      COMPTES.find((compte) => compte.acquereur_id_acquereur === acquereur.id_acquereur)
        ?.id_utilisateur ?? null,
  }))
}

/**
 * Refus du serveur pour un rattachement (RG-D10, Q-AY), ou `undefined`.
 * `idCompte` : compte modifié, exclu du contrôle d'unicité.
 */
export function refusRattachement(
  corps: Record<string, unknown>,
  idCompte: string | null,
): ErreurApiDto | null {
  const idAcquereur = acquereurSaisi(corps)
  if (idAcquereur === null) {
    return null
  }
  const dejaPris = COMPTES.some(
    (compte) => compte.acquereur_id_acquereur === idAcquereur && compte.id_utilisateur !== idCompte,
  )
  const raison =
    corps.role_code_role !== 'ACQUEREUR'
      ? 'Seul un compte acquéreur peut être rattaché à un logement.'
      : dejaPris
        ? 'Cet acquéreur a déjà un compte.'
        : null
  return raison
    ? {
        motif: 'DONNEES_INVALIDES',
        message: 'Certaines informations sont manquantes ou incorrectes.',
        details: { acquereur_id_acquereur: [raison] },
      }
    : null
}

export function creerCompteMock(corps: Record<string, unknown>): UtilisateurDto {
  compteurId += 1
  const idPerimetre = texte(corps.perimetre_id_perimetre)
  const compte: UtilisateurDto = {
    id_utilisateur: `USR-${String(compteurId).padStart(3, '0')}`,
    identifiant: texte(corps.identifiant),
    nom: texte(corps.nom),
    prenom: texte(corps.prenom),
    fonction: texte(corps.fonction),
    statut: texte(corps.statut) === 'INACTIF' ? 'INACTIF' : 'ACTIF',
    date_creation: new Date().toISOString().slice(0, 10),
    role_code_role: texte(corps.role_code_role),
    perimetre_id_perimetre: idPerimetre,
    libelle_perimetre: libellePerimetre(idPerimetre),
    acquereur_id_acquereur: acquereurSaisi(corps),
  }
  COMPTES.push(compte)
  return compte
}

export function modifierCompteMock(
  id: string,
  corps: Record<string, unknown>,
): UtilisateurDto | undefined {
  const compte = COMPTES.find((c) => c.id_utilisateur === id)
  if (!compte) {
    return undefined
  }
  compte.identifiant = texte(corps.identifiant)
  compte.nom = texte(corps.nom)
  compte.prenom = texte(corps.prenom)
  compte.fonction = texte(corps.fonction)
  compte.statut = texte(corps.statut) === 'INACTIF' ? 'INACTIF' : 'ACTIF'
  compte.role_code_role = texte(corps.role_code_role)
  compte.perimetre_id_perimetre = texte(corps.perimetre_id_perimetre)
  compte.libelle_perimetre = libellePerimetre(compte.perimetre_id_perimetre)
  if ('acquereur_id_acquereur' in corps) {
    compte.acquereur_id_acquereur = acquereurSaisi(corps)
  }
  return compte
}
