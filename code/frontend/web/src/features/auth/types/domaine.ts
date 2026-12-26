/*
  Types du domaine « Accès et droits » côté comptes et session, dérivés de CL-1.

  CL-1 fournit :
  - `Utilisateur { idUtilisateur, identifiant, nom, prenom, fonction, statut,
    dateCreation }`, avec `seConnecter(pin)`, `aLeDroit(action)`, `desactiver()` ;
  - `AffectationRole { idAffectation, dateDebut, dateFin }`, avec `estActive()`
    et `revoquer()`, qui relie un utilisateur à un rôle ;
  - `Perimetre { idPerimetre, libelle }`, avec `couvre(chantier)` et
    `couvre(magasin)`.

  EXIGENCES COUVERTES : EF-AUT-01 (comptes nominatifs), EF-AUT-02 (rôle limité
  à un périmètre), EF-AUT-04 (connexion web par identifiant et mot de passe,
  verrouillage temporaire après échecs répétés).

  SIGNALÉ : EF-AUT-04 figure parmi les quatorze exigences que le README de
  modélisation (§ 2.1) recense comme couvertes par AUCUN cas d'utilisation, et
  le diagramme UC-4 n'est pas dans les fichiers fournis. Cet écran s'appuie
  donc sur le seul texte du cahier des charges.

  Durée d'une session web : fixée par le serveur (8 h par défaut, réglage
  « Durée d'une session web » de l'administrateur). Au-delà, le serveur refuse
  le jeton et la session se ferme (`lib/api/jeton`).
*/

import type { RoleCompte } from '@/app/role-context'
import type { DroitsSession } from '@/features/auth/calculs/droits-session'

/** Statut d'un compte (CL-1 `Utilisateur.statut : Statut`). */
export type StatutCompte = 'actif' | 'inactif'

/** Périmètre d'exercice d'un rôle (CL-1 `Perimetre`). */
export type Perimetre = {
  id: string
  libelle: string
}

/** Compte nominatif (CL-1 `Utilisateur`), avec son affectation de rôle active. */
export type Utilisateur = {
  id: string
  /** Identifiant de connexion, unique. */
  identifiant: string
  nom: string
  prenom: string
  fonction: string
  statut: StatutCompte
  /** Date de création, calendaire. */
  dateCreation: string
  /**
   * Rôle actuellement affecté (CL-1 `AffectationRole` active). Un rôle de
   * terrain n'ouvre pas de session sur le poste de pilotage. `null` : membre
   * d'équipe sans accès à l'application (il existe comme personne, sans
   * affectation de rôle).
   */
  role: RoleCompte | null
  /** Périmètre de cette affectation (EF-AUT-02), `null` sans affectation. */
  idPerimetre: string | null
  libellePerimetre: string | null
  /** Acquéreur rattaché (compte acquéreur seulement), ou `null`. */
  idAcquereur: string | null
}

/** Acquéreur auquel rattacher un compte acquéreur (RG-D10 : un compte au plus). */
export type AcquereurARattacher = {
  id: string
  nom: string
  prenom: string
  numeroLogement: string
  /** Compte déjà rattaché, ou `null`. */
  idCompte: string | null
}

/** Session ouverte sur le poste de pilotage, avec les droits effectifs du compte. */
export type Session = DroitsSession & {
  utilisateur: Utilisateur
  /** Jeton opaque fourni par le serveur ; jamais interprété par le client. */
  jeton: string
}

/** Saisie de l'écran de connexion (EF-AUT-04 : identifiant + mot de passe). */
export type IdentifiantsConnexion = {
  identifiant: string
  motDePasse: string
}

/**
 * Échec de connexion, tel que le serveur le qualifie.
 *
 * `verrouille` correspond au verrouillage temporaire après échecs répétés
 * exigé par EF-AUT-04 ; `secondesRestantes` indique l'attente.
 */
export type EchecConnexion = {
  /** `sans_acces_web` : compte de terrain, qui se sert de l'application mobile. */
  motif: 'identifiants' | 'compte_inactif' | 'verrouille' | 'sans_acces_web'
  message: string
  secondesRestantes?: number
}

/** Création ou modification d'un compte (EF-AUT-01, EF-AUT-02). */
export type SaisieCompte = {
  identifiant: string
  nom: string
  prenom: string
  fonction: string
  role: RoleCompte
  idPerimetre: string
  statut: StatutCompte
  /** Acquéreur rattaché ; ignoré (détaché) pour un autre rôle que l'acquéreur. */
  idAcquereur: string | null
  /**
   * Mot de passe saisi par l'administrateur (arbitrage Q12) : obligatoire à la
   * création, facultatif ensuite (vide = inchangé). Jamais relu ni affiché.
   */
  motDePasse?: string
}
