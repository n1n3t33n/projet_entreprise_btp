/*
  Données de démonstration des équipes, des membres et des affectations
  (MPD-1 `equipe`, `membre_equipe` ; MPD-5 `fiche_route`, `ligne_fiche_route`).

  Reflet du jeu `domaines/identite/demo.py` : deux équipes du chantier de
  Grand-Bassam. Le responsable technique (USR-003, Koffi N'Guessan) est chef de
  la première. Les techniciens de terrain n'ont pas de compte web : ils sont
  connus par un identifiant et un nom, ce qui suffit à la composition et à
  l'affectation. Mêmes règles que le serveur : code unique, équipe désactivée
  sans nouveau membre, appartenance close et jamais effacée, une ligne par
  personne et par équipe ; un seul chef en poste si le réglage
  « Plusieurs chefs par équipe » vaut non. Tout vit en mémoire le temps de la
  session.
*/

import type {
  CandidatEquipeDto,
  EquipeDto,
  FicheRouteDto,
  MembreEquipeDto,
} from '@/features/equipes/api/dto'
import { listerComptes } from '@/lib/mocks/auth-grand-bassam'
import { construireEtape } from '@/lib/mocks/avancement-grand-bassam'
import { valeurReglageMock } from '@/lib/mocks/reglages-grand-bassam'

type EquipeRecord = Omit<EquipeDto, 'nombre_membres'>
type MembreRecord = Omit<MembreEquipeDto, 'en_cours'>
type Refus = { statut: number; motif: string; message: string }

/** Personnel de terrain sans compte web (membres sans accès du serveur). */
const TERRAIN: CandidatEquipeDto[] = [
  { id_utilisateur: 'USR-T01', nom_utilisateur: 'Adama Koné', fonction: 'Maçon' },
  { id_utilisateur: 'USR-T02', nom_utilisateur: 'Issa Ouattara', fonction: 'Ferrailleur' },
  { id_utilisateur: 'USR-T03', nom_utilisateur: 'Fatou Sanogo', fonction: 'Cheffe de chantier' },
  { id_utilisateur: 'USR-T04', nom_utilisateur: 'Bakary Cissé', fonction: 'Carreleur' },
]

const EQUIPES_INITIALES: EquipeRecord[] = [
  { id_equipe: 'EQ-001', code: 'GO-A', libelle: 'Gros œuvre — équipe A', actif: true },
  { id_equipe: 'EQ-002', code: 'SO-B', libelle: 'Second œuvre — équipe B', actif: true },
]

function membre(
  idUtilisateur: string,
  idEquipe: string,
  chef: boolean,
  debut: string,
): MembreRecord {
  const personne = candidats().find((c) => c.id_utilisateur === idUtilisateur)
  return {
    utilisateur_id_utilisateur: idUtilisateur,
    equipe_id_equipe: idEquipe,
    nom_utilisateur: personne?.nom_utilisateur ?? idUtilisateur,
    fonction: personne?.fonction ?? '',
    est_chef_equipe: chef,
    date_debut: debut,
    date_fin: null,
  }
}

let equipes: EquipeRecord[] = []
let membres: MembreRecord[] = []
let fiches: FicheRouteDto[] = []
let compteur = 0

function aujourdHui(): string {
  return new Date().toISOString().slice(0, 10)
}

function enCours(record: MembreRecord, jour = aujourdHui()): boolean {
  return record.date_debut <= jour && (record.date_fin === null || record.date_fin >= jour)
}

function versMembre(record: MembreRecord): MembreEquipeDto {
  return { ...record, en_cours: enCours(record) }
}

function versEquipe(record: EquipeRecord): EquipeDto {
  const nombre = membres.filter((m) => m.equipe_id_equipe === record.id_equipe && enCours(m))
  return { ...record, nombre_membres: nombre.length }
}

/** Remet les données de départ (au chargement et pour les tests). */
export function reinitialiserEquipes(): void {
  equipes = EQUIPES_INITIALES.map((equipe) => ({ ...equipe }))
  membres = [
    membre('USR-003', 'EQ-001', true, '2026-09-05'),
    membre('USR-T01', 'EQ-001', false, '2026-09-10'),
    membre('USR-T02', 'EQ-001', false, '2026-09-10'),
    membre('USR-T03', 'EQ-002', true, '2026-09-15'),
    membre('USR-T04', 'EQ-002', false, '2026-09-20'),
  ]
  fiches = []
  compteur = 0
}

/** Refus d'un second chef quand l'entreprise n'en veut qu'un (comme le serveur). */
function refusChef(idEquipe: string, idUtilisateur: string): Refus | undefined {
  if (valeurReglageMock('plusieurs_chefs_equipe') !== 'false') {
    return undefined
  }
  const chef = membres.find(
    (m) =>
      m.equipe_id_equipe === idEquipe &&
      m.utilisateur_id_utilisateur !== idUtilisateur &&
      m.est_chef_equipe &&
      enCours(m),
  )
  if (!chef) {
    return undefined
  }
  return {
    statut: 409,
    motif: 'CHEF_DEJA_NOMME',
    message: `Cette équipe a déjà un chef d'équipe (${chef.nom_utilisateur}). Retirez-lui ce rôle avant d'en nommer un autre : un seul chef par équipe est permis.`,
  }
}

export function candidats(): CandidatEquipeDto[] {
  const comptes = listerComptes()
    .filter((compte) => compte.statut === 'ACTIF' && compte.role_code_role !== 'ACQUEREUR')
    .map((compte) => ({
      id_utilisateur: compte.id_utilisateur,
      nom_utilisateur: `${compte.prenom} ${compte.nom}`,
      fonction: compte.fonction,
    }))
  return [...comptes, ...TERRAIN].sort((a, b) => a.nom_utilisateur.localeCompare(b.nom_utilisateur))
}

export function listerEquipes(): EquipeDto[] {
  return [...equipes]
    .sort((a, b) => Number(b.actif) - Number(a.actif) || a.code.localeCompare(b.code))
    .map(versEquipe)
}

export function listerMembres(idEquipe: string): MembreEquipeDto[] {
  return membres
    .filter((m) => m.equipe_id_equipe === idEquipe)
    .sort((a, b) => Number(enCours(b)) - Number(enCours(a)))
    .map(versMembre)
}

export function creerEquipe(code: string, libelle: string): EquipeDto | Refus {
  const normalise = code.trim().toUpperCase()
  if (equipes.some((equipe) => equipe.code === normalise)) {
    return { statut: 409, motif: 'CODE_DEJA_PRIS', message: 'Une équipe porte déjà ce code.' }
  }
  compteur += 1
  const equipe = {
    id_equipe: `EQ-N${compteur}`,
    code: normalise,
    libelle: libelle.trim(),
    actif: true,
  }
  equipes.push(equipe)
  return versEquipe(equipe)
}

export function modifierEquipe(id: string, libelle: string, actif: boolean): EquipeDto | Refus {
  const equipe = equipes.find((e) => e.id_equipe === id)
  if (!equipe) {
    return { statut: 404, motif: 'INTROUVABLE', message: 'Cette équipe est introuvable.' }
  }
  equipe.libelle = libelle.trim()
  equipe.actif = actif
  return versEquipe(equipe)
}

export function ajouterMembre(
  idEquipe: string,
  idUtilisateur: string,
  chef: boolean,
): MembreEquipeDto | Refus {
  const equipe = equipes.find((e) => e.id_equipe === idEquipe)
  if (!equipe) {
    return { statut: 404, motif: 'INTROUVABLE', message: 'Cette équipe est introuvable.' }
  }
  if (!equipe.actif) {
    return {
      statut: 409,
      motif: 'EQUIPE_INACTIVE',
      message: "Cette équipe est désactivée : réactivez-la avant d'y ajouter un membre.",
    }
  }
  if (!candidats().some((c) => c.id_utilisateur === idUtilisateur)) {
    return {
      statut: 400,
      motif: 'MEMBRE_INVALIDE',
      message: 'Ce compte ne peut pas rejoindre une équipe (inactif ou acquéreur).',
    }
  }
  const refus = chef ? refusChef(idEquipe, idUtilisateur) : undefined
  if (refus) {
    return refus
  }
  const existante = membres.find(
    (m) => m.equipe_id_equipe === idEquipe && m.utilisateur_id_utilisateur === idUtilisateur,
  )
  if (existante && enCours(existante)) {
    return {
      statut: 409,
      motif: 'DEJA_MEMBRE',
      message: "Cette personne fait déjà partie de l'équipe.",
    }
  }
  if (existante) {
    // Retour dans l'équipe : la ligne unique (MPD) est rouverte.
    Object.assign(existante, { est_chef_equipe: chef, date_debut: aujourdHui(), date_fin: null })
    return versMembre(existante)
  }
  const nouveau = membre(idUtilisateur, idEquipe, chef, aujourdHui())
  membres.push(nouveau)
  return versMembre(nouveau)
}

export function modifierMembre(
  idEquipe: string,
  idUtilisateur: string,
  chef: boolean,
  dateFin: string | null,
): MembreEquipeDto | Refus {
  const record = membres.find(
    (m) => m.equipe_id_equipe === idEquipe && m.utilisateur_id_utilisateur === idUtilisateur,
  )
  if (!record) {
    return { statut: 404, motif: 'INTROUVABLE', message: "Cette personne n'est pas dans l'équipe." }
  }
  if (dateFin !== null && dateFin < record.date_debut) {
    return {
      statut: 400,
      motif: 'DATES_INCOHERENTES',
      message: "La date de fin précède la date d'arrivée dans l'équipe.",
    }
  }
  const refus = chef && !record.est_chef_equipe ? refusChef(idEquipe, idUtilisateur) : undefined
  if (refus) {
    return refus
  }
  record.est_chef_equipe = chef
  record.date_fin = dateFin
  return versMembre(record)
}

export function listerFiches(idTechnicien: string | undefined): FicheRouteDto[] {
  return fiches.filter(
    (fiche) => !idTechnicien || fiche.utilisateur_id_utilisateur === idTechnicien,
  )
}

/** Affecte des étapes : elles quittent toute autre fiche ouverte (RG-A3). */
export function affecter(
  idsEtapes: string[],
  idTechnicien: string,
  datePrevue: string | null,
): FicheRouteDto['lignes'][number]['etape'][] | Refus {
  const personne = candidats().find((c) => c.id_utilisateur === idTechnicien)
  if (!personne) {
    return { statut: 400, motif: 'VALIDATION', message: 'Technicien inconnu.' }
  }
  const etapes = idsEtapes.map(construireEtape).filter((e) => e !== undefined)
  for (const fiche of fiches) {
    fiche.lignes = fiche.lignes.filter((ligne) => !idsEtapes.includes(ligne.etape.id_etape))
  }
  let fiche = fiches.find(
    (f) => f.utilisateur_id_utilisateur === idTechnicien && f.statut === 'OUVERTE',
  )
  if (!fiche) {
    compteur += 1
    fiche = {
      id_fiche: `FR-${String(compteur).padStart(3, '0')}`,
      type_cycle: 'SEMAINE',
      date_debut: aujourdHui(),
      date_fin: null,
      statut: 'OUVERTE',
      date_cloture: null,
      utilisateur_id_utilisateur: idTechnicien,
      nom_technicien: personne.nom_utilisateur,
      lignes: [],
    }
    fiches.push(fiche)
  }
  const affectees = etapes.map((etape) => ({
    ...etape,
    date_prevue: datePrevue ?? etape.date_prevue,
  }))
  for (const etape of affectees) {
    compteur += 1
    fiche.lignes.push({
      id_ligne: `LF-${compteur}`,
      ordre: fiche.lignes.length + 1,
      reportee: false,
      motif_report: null,
      etape,
    })
  }
  return affectees
}

reinitialiserEquipes()
