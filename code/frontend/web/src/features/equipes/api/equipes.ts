/*
  Appels réseau du module « équipes et affectation » (EF-REF-06), sur le client
  axios partagé.

  Composition (`domaines/identite`) : équipes, membres, candidats ; écriture
  réservée à `api.equipes.creer` / `api.equipes.modifier`.
  Affectation (`domaines/avancement`, F-13) : fiches de route d'un technicien
  (`GET /fiches-route?technicien=`) et affectation d'étapes
  (`POST /fiches-route/affectations`). Les étapes se lisent par logement avec
  les appels du module avancement, sans doublon.
*/

import { http } from '@/lib/api/http'
import { mapperLigneEtape } from '@/features/avancement/api/mapping'
import type {
  CandidatEquipeDto,
  EquipeDto,
  FicheRouteDto,
  MembreEquipeDto,
  StatutFicheDb,
  TypeCycleDb,
} from '@/features/equipes/api/dto'
import type { LigneEtapeDto } from '@/features/avancement/api/dto'
import type { LigneEtape } from '@/features/avancement/types/vues'
import type {
  CandidatEquipe,
  Equipe,
  FicheRouteAffectation,
  MembreEquipe,
  ModificationEquipe,
  ModificationMembre,
  SaisieAffectation,
  SaisieEquipe,
  SaisieMembre,
} from '@/features/equipes/types/domaine'

const CYCLE_DEPUIS_DB: Record<TypeCycleDb, FicheRouteAffectation['typeCycle']> = {
  JOUR: 'jour',
  SEMAINE: 'semaine',
  QUINZAINE: 'quinzaine',
  LOGEMENT: 'logement',
}

const STATUT_FICHE_DEPUIS_DB: Record<StatutFicheDb, FicheRouteAffectation['statut']> = {
  OUVERTE: 'ouverte',
  CLOTUREE: 'cloturee',
}

export function mapperEquipe(dto: EquipeDto): Equipe {
  return {
    id: dto.id_equipe,
    code: dto.code,
    libelle: dto.libelle,
    actif: dto.actif,
    nombreMembres: dto.nombre_membres ?? 0,
  }
}

export function mapperMembre(dto: MembreEquipeDto): MembreEquipe {
  return {
    idUtilisateur: dto.utilisateur_id_utilisateur,
    idEquipe: dto.equipe_id_equipe,
    nom: dto.nom_utilisateur,
    fonction: dto.fonction ?? '',
    estChefEquipe: dto.est_chef_equipe,
    dateDebut: dto.date_debut,
    dateFin: dto.date_fin,
    enCours: dto.en_cours,
  }
}

function mapperCandidat(dto: CandidatEquipeDto): CandidatEquipe {
  return {
    idUtilisateur: dto.id_utilisateur,
    nom: dto.nom_utilisateur,
    fonction: dto.fonction ?? '',
  }
}

export function mapperFiche(dto: FicheRouteDto): FicheRouteAffectation {
  return {
    idFiche: dto.id_fiche,
    idUtilisateur: dto.utilisateur_id_utilisateur,
    nomUtilisateur: dto.nom_technicien,
    typeCycle: CYCLE_DEPUIS_DB[dto.type_cycle] ?? 'semaine',
    dateDebut: dto.date_debut,
    dateFin: dto.date_fin,
    statut: STATUT_FICHE_DEPUIS_DB[dto.statut] ?? 'ouverte',
    lignes: dto.lignes.map((ligne) => ({
      idLigne: ligne.id_ligne,
      ordre: ligne.ordre,
      reportee: ligne.reportee,
      motifReport: ligne.motif_report,
      etape: mapperLigneEtape(ligne.etape),
    })),
  }
}

// --- Composition (EF-REF-06) -------------------------------------------------

/** Liste des équipes, actives d'abord (MPD-1 `equipe`). */
export async function listerEquipes(): Promise<Equipe[]> {
  const reponse = await http.get<EquipeDto[]>('/equipes')
  return reponse.data.map(mapperEquipe)
}

export async function creerEquipe(saisie: SaisieEquipe): Promise<Equipe> {
  const reponse = await http.post<EquipeDto>('/equipes', {
    code: saisie.code,
    libelle: saisie.libelle,
  })
  return mapperEquipe(reponse.data)
}

export async function modifierEquipe(
  idEquipe: string,
  modification: ModificationEquipe,
): Promise<Equipe> {
  const reponse = await http.put<EquipeDto>(`/equipes/${idEquipe}`, {
    libelle: modification.libelle,
    actif: modification.actif,
  })
  return mapperEquipe(reponse.data)
}

/** Membres d'une équipe, appartenances closes comprises (MPD-1 `membre_equipe`). */
export async function listerMembres(idEquipe: string): Promise<MembreEquipe[]> {
  const reponse = await http.get<MembreEquipeDto[]>(`/equipes/${idEquipe}/membres`)
  return reponse.data.map(mapperMembre)
}

/** Comptes pouvant rejoindre une équipe (réservé à qui compose les équipes). */
export async function listerCandidats(): Promise<CandidatEquipe[]> {
  const reponse = await http.get<CandidatEquipeDto[]>('/equipes/candidats')
  return reponse.data.map(mapperCandidat)
}

export async function ajouterMembre(idEquipe: string, saisie: SaisieMembre): Promise<MembreEquipe> {
  const reponse = await http.post<MembreEquipeDto>(`/equipes/${idEquipe}/membres`, {
    utilisateur_id_utilisateur: saisie.idUtilisateur,
    est_chef_equipe: saisie.estChefEquipe,
  })
  return mapperMembre(reponse.data)
}

export async function modifierMembre(
  idEquipe: string,
  idUtilisateur: string,
  modification: ModificationMembre,
): Promise<MembreEquipe> {
  const reponse = await http.put<MembreEquipeDto>(`/equipes/${idEquipe}/membres/${idUtilisateur}`, {
    est_chef_equipe: modification.estChefEquipe,
    date_fin: modification.dateFin,
  })
  return mapperMembre(reponse.data)
}

// --- Affectation (EF-AVA-02, fiches de route) --------------------------------

/** Fiches de route d'un technicien, les plus récentes d'abord. */
export async function listerFichesTechnicien(
  idTechnicien: string,
): Promise<FicheRouteAffectation[]> {
  const reponse = await http.get<FicheRouteDto[]>('/fiches-route', {
    params: { technicien: idTechnicien },
  })
  return reponse.data.map(mapperFiche)
}

/**
 * Affecte des étapes à un technicien. Le serveur les inscrit sur la fiche du
 * cycle en cours de ce technicien et trace toute réaffectation (RG-A3).
 */
export async function affecterEtapes(saisie: SaisieAffectation): Promise<LigneEtape[]> {
  const reponse = await http.post<LigneEtapeDto[]>('/fiches-route/affectations', {
    etapes: saisie.idsEtapes,
    technicien_id_utilisateur: saisie.idTechnicien,
    date_prevue: saisie.datePrevue,
  })
  return reponse.data.map(mapperLigneEtape)
}
