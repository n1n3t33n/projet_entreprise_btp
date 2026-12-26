/*
  Appels réseau de la connexion et des comptes.

  La couche traduit les erreurs HTTP de connexion en un échec typé
  (`EchecConnexion`) plutôt qu'en exception brute : l'écran doit distinguer un
  mot de passe erroné d'un compte désactivé ou d'un verrouillage temporaire
  (EF-AUT-04), et afficher l'attente restante.

  Les codes de rôle sont convertis ici, à la frontière : majuscules côté API,
  minuscules dans le web (`role-context`).
*/

import axios from 'axios'
import { http } from '@/lib/api/http'
import { DELAI_REVEIL_MS, reveillerServeur } from '@/lib/api/reveil'
import { mocksActifs } from '@/lib/mocks'
import { estRoleWeb, roleDepuisApi, roleVersApi } from '@/app/role-context'
import { droitsDeSession, type DroitsSession } from '@/features/auth/calculs/droits-session'
import type {
  AcquereurARattacher,
  EchecConnexion,
  IdentifiantsConnexion,
  Perimetre,
  SaisieCompte,
  Session,
  StatutCompte,
  Utilisateur,
} from '@/features/auth/types/domaine'
import type {
  EchecConnexionDto,
  AcquereurARattacherDto,
  PerimetreDto,
  ProfilDto,
  SessionDto,
  UtilisateurDto,
} from '@/features/auth/api/dto'
import { tr } from '@/i18n/tr'

/** Erreur de connexion portant le motif qualifié par le serveur. */
export class ErreurConnexion extends Error {
  readonly echec: EchecConnexion

  constructor(echec: EchecConnexion) {
    super(echec.message)
    this.name = 'ErreurConnexion'
    this.echec = echec
  }
}

function statutDepuisDb(valeur: string): StatutCompte {
  return valeur === 'INACTIF' ? 'inactif' : 'actif'
}

export function mapperUtilisateur(dto: UtilisateurDto): Utilisateur {
  return {
    id: dto.id_utilisateur,
    identifiant: dto.identifiant,
    nom: dto.nom,
    prenom: dto.prenom,
    fonction: dto.fonction,
    statut: statutDepuisDb(dto.statut),
    dateCreation: dto.date_creation,
    // Sans affectation, le compte n'a pas de rôle (membre sans accès). Un rôle
    // inconnu retombe sur le plus restreint plutôt que d'élargir des accès
    // (les rôles du serveur sont une liste fermée : cas théorique).
    role: dto.role_code_role === null ? null : (roleDepuisApi(dto.role_code_role) ?? 'acquereur'),
    idPerimetre: dto.perimetre_id_perimetre,
    libellePerimetre: dto.libelle_perimetre,
    idAcquereur: dto.acquereur_id_acquereur ?? null,
  }
}

function corpsSaisie(saisie: SaisieCompte): Record<string, unknown> {
  return {
    identifiant: saisie.identifiant,
    nom: saisie.nom,
    prenom: saisie.prenom,
    fonction: saisie.fonction,
    statut: saisie.statut.toUpperCase(),
    role_code_role: roleVersApi(saisie.role),
    perimetre_id_perimetre: saisie.idPerimetre,
    // Seul un compte acquéreur se rattache ; tout autre rôle est détaché (Q-AY).
    acquereur_id_acquereur: saisie.role === 'acquereur' ? saisie.idAcquereur : null,
    // Absent quand il est vide : le serveur garde alors le mot de passe actuel.
    ...(saisie.motDePasse ? { mot_de_passe: saisie.motDePasse } : {}),
  }
}

const MOTIFS: Record<string, EchecConnexion['motif']> = {
  IDENTIFIANTS: 'identifiants',
  COMPTE_INACTIF: 'compte_inactif',
  VERROUILLE: 'verrouille',
}

/**
 * Ouvre une session (EF-AUT-04). Lève `ErreurConnexion` en cas d'échec, y
 * compris pour un compte de terrain : le serveur l'authentifie (il sert aussi
 * le mobile), mais le poste de pilotage ne lui est pas destiné.
 */
export async function seConnecter(identifiants: IdentifiantsConnexion): Promise<Session> {
  const donnees = await demanderSession(identifiants)
  const session: Session = {
    jeton: donnees.jeton,
    utilisateur: mapperUtilisateur(donnees.utilisateur),
    ...droitsDeSession(donnees.droits),
  }
  if (!estRoleWeb(session.utilisateur.role)) {
    // La session ouverte côté serveur est refermée aussitôt (trace RG-D9).
    void seDeconnecter(session.jeton).catch(() => undefined)
    throw new ErreurConnexion({
      motif: 'sans_acces_web',
      message: tr(
        "Ce compte s'utilise sur l'application mobile de chantier, pas sur le poste de pilotage.",
      ),
    })
  }
  return session
}

async function demanderSession(identifiants: IdentifiantsConnexion): Promise<SessionDto> {
  try {
    // Délai long : la connexion est souvent la première requête après une
    // pause, quand le serveur de démonstration se réveille (environ 1 min).
    // L'écran le dit au-delà de quelques secondes d'attente.
    const reponse = await http.post<SessionDto>(
      '/auth/connexion',
      { identifiant: identifiants.identifiant, mot_de_passe: identifiants.motDePasse },
      { timeout: DELAI_REVEIL_MS },
    )
    return reponse.data
  } catch (erreur) {
    // `isAxiosError` plutôt qu'un `instanceof` : l'adaptateur de simulation
    // rejette avec un objet porteur du drapeau, sans être une instance.
    const donnees = axios.isAxiosError(erreur)
      ? (erreur.response?.data as EchecConnexionDto | undefined)
      : undefined

    if (donnees?.motif) {
      throw new ErreurConnexion({
        motif: MOTIFS[donnees.motif] ?? 'identifiants',
        message: donnees.message,
        secondesRestantes: donnees.secondes_restantes,
      })
    }
    throw new ErreurConnexion({
      motif: 'identifiants',
      message: tr('La connexion a échoué. Réessayez dans un instant.'),
    })
  }
}

/**
 * Réveille le serveur pendant que la personne saisit ses identifiants : la
 * connexion trouve alors un serveur prêt. Sans effet en simulation.
 */
export function reveillerApi(): Promise<boolean> {
  return mocksActifs() ? Promise.resolve(true) : reveillerServeur(http)
}

/**
 * Ferme la session côté serveur. Le jeton est passé explicitement : le client
 * l'a déjà oublié quand la requête part. L'échec n'empêche pas la
 * déconnexion locale.
 */
export async function seDeconnecter(jeton: string): Promise<void> {
  await http.post('/auth/deconnexion', {}, { headers: { Authorization: `Bearer ${jeton}` } })
}

/** Relit les droits effectifs du compte connecté (`GET /auth/moi`). */
export async function lireMesDroits(): Promise<DroitsSession> {
  const reponse = await http.get<ProfilDto>('/auth/moi')
  return droitsDeSession(reponse.data.droits)
}

/* ----------------------------- Comptes (EF-AUT-01/02) --------------------- */

export async function listerComptes(): Promise<Utilisateur[]> {
  const reponse = await http.get<UtilisateurDto[]>('/auth/comptes')
  return reponse.data.map(mapperUtilisateur)
}

export async function listerPerimetres(): Promise<Perimetre[]> {
  const reponse = await http.get<PerimetreDto[]>('/auth/perimetres')
  return reponse.data.map((dto) => ({ id: dto.id_perimetre, libelle: dto.libelle }))
}

/** Acquéreurs proposés au rattachement d'un compte acquéreur (F-16). */
export async function listerAcquereurs(): Promise<AcquereurARattacher[]> {
  const reponse = await http.get<AcquereurARattacherDto[]>('/auth/acquereurs')
  return reponse.data.map((dto) => ({
    id: dto.id_acquereur,
    nom: dto.nom,
    prenom: dto.prenom,
    numeroLogement: dto.numero_logement,
    idCompte: dto.id_compte,
  }))
}

export async function creerCompte(saisie: SaisieCompte): Promise<void> {
  await http.post('/auth/comptes', corpsSaisie(saisie))
}

export async function modifierCompte(id: string, saisie: SaisieCompte): Promise<void> {
  await http.put(`/auth/comptes/${id}`, corpsSaisie(saisie))
}
