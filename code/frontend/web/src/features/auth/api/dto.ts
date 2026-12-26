/*
  Formes servies par l'API pour les comptes et la session, calquées sur CL-1 et
  sur les conventions du MPD (snake_case, énumérés en `UPPER_SNAKE`).

  Le mot de passe ne circule que dans le corps de la requête de connexion, en
  clair sur HTTPS, et n'est jamais renvoyé : le cahier des charges impose des
  mots de passe « hachés » côté serveur.
*/

import type { DroitEffectifBrut } from '@/features/auth/calculs/droits-session'

export type PerimetreDto = {
  id_perimetre: string
  libelle: string
}

export type UtilisateurDto = {
  id_utilisateur: string
  identifiant: string
  nom: string
  prenom: string
  fonction: string
  /** `UPPER_SNAKE` : ACTIF, INACTIF. */
  statut: string
  date_creation: string
  /**
   * Code du rôle affecté (table `role`), ou `null` pour un membre d'équipe
   * sans accès à l'application (aucune affectation active).
   */
  role_code_role: string | null
  /** Périmètre de l'affectation principale, `null` sans affectation. */
  perimetre_id_perimetre: string | null
  /** Libellé du périmètre, joint par le serveur ; `null` sans affectation. */
  libelle_perimetre: string | null
  /** Acquéreur rattaché (compte ACQUEREUR seulement, Q-AY), ou `null`. */
  acquereur_id_acquereur?: string | null
}

/** Acquéreur proposé au rattachement d'un compte (`GET /auth/acquereurs`, F-16). */
export type AcquereurARattacherDto = {
  id_acquereur: string
  nom: string
  prenom: string
  numero_logement: string
  /** Compte déjà rattaché, ou `null` si l'acquéreur est libre. */
  id_compte: string | null
}

/** Droit effectif du compte (permission accordée à son rôle, avec sa portée). */
export type DroitEffectifDto = DroitEffectifBrut & {
  /** `UPPER_SNAKE` : GLOBALE, PERIMETRE. */
  portee: string
}

export type SessionDto = {
  jeton: string
  utilisateur: UtilisateurDto
  /** Droits effectifs du compte : écrans ouverts et permissions d'API. */
  droits: DroitEffectifDto[]
}

/** `GET /auth/moi` : profil et droits effectifs (parties utiles au web). */
export type ProfilDto = {
  utilisateur: UtilisateurDto
  droits: DroitEffectifDto[]
}

/** Corps d'erreur renvoyé par `POST /auth/connexion` en cas d'échec. */
export type EchecConnexionDto = {
  /** `IDENTIFIANTS`, `COMPTE_INACTIF` ou `VERROUILLE`. */
  motif: string
  message: string
  secondes_restantes?: number
}
