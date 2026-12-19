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
  /** Code du rôle affecté (table `role`). */
  role_code_role: string
  perimetre_id_perimetre: string
  /** Libellé du périmètre, joint par le serveur. */
  libelle_perimetre: string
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
