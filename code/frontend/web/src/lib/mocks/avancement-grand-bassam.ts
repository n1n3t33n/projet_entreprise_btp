/*
  Données de démonstration de l'avancement, chantier pilote de Grand-Bassam.

  Trois zones, douze logements, une gamme de dix étapes types de poids total
  100. Les statuts sont répartis sur tout le cycle (ET-1) pour couvrir les cas :
  étapes validées, en cours, à valider (terminées déclarées à contrôle),
  bloquées (avec motif) et en retard. Quelques étapes sont déclarées par
  l'utilisateur courant, pour illustrer le refus de validation par soi-même
  (RG-D11).

  Forme servie identique à l'API (dto). L'état vit en mémoire le temps de la
  session : valider ou bloquer une étape met à jour les agrégats comme le ferait
  le serveur. Les pourcentages sont recalculés à partir des étapes, la
  modélisation ne portant pas de lien stable vers la portée agrégée (§ 6.4).
*/

import {
  corpsEtatDemo,
  etapesModeleDemo,
  type EtapeModeleSeed,
} from '@/lib/mocks/gammes-grand-bassam'
import type {
  EvenementExecutionDto,
  LigneEtapeDto,
  LigneLogementDto,
  MotifBlocageDto,
  StatutEtapeDb,
  StatutLogementDb,
  SyntheseAvancementDto,
  ZoneDto,
} from '@/features/avancement/api/dto'

/**
 * Horloge de la démonstration. Toutes les dates simulées sont calculées par
 * rapport à cet instant, pour que les écrans soient reproductibles. Exportée
 * sous le nom `DATE_REFERENCE` afin que les autres jeux de données simulées
 * (pilotage) calculent leurs retards sur la même référence.
 */
const MAINTENANT = new Date('2026-11-08T08:00:00.000Z')
export const DATE_REFERENCE = MAINTENANT

function ajouterJours(base: Date, jours: number): Date {
  const copie = new Date(base)
  copie.setUTCDate(copie.getUTCDate() + jours)
  return copie
}

function dateSeule(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export const ZONES: ZoneDto[] = [
  { id_zone: 'ZON-A', code: 'A', nom: 'Îlot A', id_chantier: 'CH-GB' },
  { id_zone: 'ZON-B', code: 'B', nom: 'Îlot B', id_chantier: 'CH-GB' },
  { id_zone: 'ZON-C', code: 'C', nom: 'Îlot C', id_chantier: 'CH-GB' },
]

export const TYPES_LOGEMENT: Record<string, string> = {
  VILLA3: 'Villa 3 pièces',
  VILLA4: 'Villa 4 pièces',
  DUPLEX: 'Duplex',
}

/*
  Corps d'état et gamme de référence proviennent désormais du référentiel géré
  (`gammes-grand-bassam`), source unique depuis l'étape 11. Le contenu est
  identique à ce qui était codé ici : dix étapes types, poids total 100, mêmes
  codes et mêmes corps d'état, de sorte que l'instanciation des logements et les
  identifiants d'événements restent inchangés. Ces listes sont un instantané
  figé à l'instanciation : publier une nouvelle version de gamme à l'écran ne
  réécrit pas les étapes des logements déjà en cours.
*/
const CORPS_ETAT = corpsEtatDemo()

const ETAPES_MODELE: EtapeModeleSeed[] = etapesModeleDemo()

const POIDS_TOTAL = ETAPES_MODELE.reduce((somme, etape) => somme + etape.poids, 0)

export const MOTIFS_BLOCAGE: MotifBlocageDto[] = [
  {
    code_motif: 'MANQUE_MATERIEL',
    libelle: 'Manque de matériel',
    requiert_article: true,
    actif: true,
  },
  {
    code_motif: 'ATTENTE_CLIENT',
    libelle: 'Attente de décision client',
    requiert_article: false,
    actif: true,
  },
  { code_motif: 'INTEMPERIES', libelle: 'Intempéries', requiert_article: false, actif: true },
  {
    code_motif: 'DEFAUT_TECHNIQUE',
    libelle: 'Défaut technique à reprendre',
    requiert_article: false,
    actif: true,
  },
  {
    code_motif: 'ACCES_IMPOSSIBLE',
    libelle: 'Accès au logement impossible',
    requiert_article: false,
    actif: true,
  },
]

const TYPES_PAR_INDEX = ['VILLA3', 'VILLA4', 'DUPLEX']
const ZONES_IDS = ['ZON-A', 'ZON-B', 'ZON-C']
const TECHNICIENS = [
  { id: 'U-TEC-A', nom: 'Koffi N.' },
  { id: 'U-TEC-B', nom: 'Aya T.' },
  { id: 'U-TEC-C', nom: 'Mamadou D.' },
]

function technicien(index: number): { id: string; nom: string } {
  return TECHNICIENS[index % TECHNICIENS.length]!
}

type EtapeRecord = {
  idEtape: string
  idLogement: string
  idEtapeModele: string
  statut: StatutEtapeDb
  datePrevue: string | null
  dateFinDeclaree: string | null
  dateValidation: string | null
  idAuteurDeclaration: string | null
  nomAuteurDeclaration: string | null
}

export type LogementRecord = {
  idLogement: string
  numero: string
  idZone: string
  codeType: string
  statut: StatutLogementDb
}

export const logements: LogementRecord[] = []
const etapesParLogement = new Map<string, EtapeRecord[]>()
const evenements: EvenementExecutionDto[] = []
let compteurEvenement = 0

function ajouterEvenement(
  idEtape: string,
  avant: StatutEtapeDb | null,
  apres: StatutEtapeDb,
  horodatage: Date,
  auteur: { id: string; nom: string },
  options: {
    commentaire?: string | null
    motif?: string | null
    delegation?: boolean
    /**
     * Minutes écoulées entre la saisie sur l'appareil et la réception par le
     * serveur. Zéro pour une action faite depuis le poste de pilotage ; une
     * valeur positive simule une saisie mobile remontée en différé (RG-Y3).
     */
    delaiSynchroMinutes?: number
    article?: string | null
  } = {},
): void {
  compteurEvenement += 1
  // Un journal d'exécution ne peut pas contenir d'événement futur : il
  // enregistre ce qui s'est produit. Les dates du jeu de démonstration étant
  // calculées à partir de l'ordre des étapes, certaines tombaient après
  // l'horloge de référence ; on les y ramène.
  const instant = horodatage.getTime() > MAINTENANT.getTime() ? MAINTENANT : horodatage
  const delai = options.delaiSynchroMinutes ?? 0
  const horodatageAppareil = new Date(instant.getTime() - delai * 60_000)
  evenements.push({
    uuid: `EVX-${String(compteurEvenement).padStart(5, '0')}`,
    etape_travaux_id_etape: idEtape,
    statut_avant: avant,
    statut_apres: apres,
    horodatage_appareil: horodatageAppareil.toISOString(),
    horodatage_serveur: instant.toISOString(),
    commentaire: options.commentaire ?? null,
    utilisateur_id_utilisateur: auteur.id,
    nom_auteur: auteur.nom,
    est_delegation: options.delegation ?? false,
    motif_blocage_code_motif: options.motif ?? null,
    article_id_article: options.article ?? null,
  })
}

/**
 * Compte du responsable technique de démonstration (`k.n-guessan`,
 * auth-grand-bassam) : il a déclaré une étape du premier logement, qu'il ne
 * peut donc pas valider lui-même (RG-D11).
 */
const RESPONSABLE_DEMO = { id: 'USR-003', nom: "Koffi N'Guessan" }

// Construction déterministe des douze logements et de leurs étapes.
for (let i = 0; i < 12; i += 1) {
  const numero = `${ZONES_IDS[i % 3]!.slice(-1)}${String(Math.floor(i / 3) + 1).padStart(2, '0')}`
  const idLogement = `LOG-${String(i + 1).padStart(2, '0')}`
  const codeType = TYPES_PAR_INDEX[i % 3]!
  const idZone = ZONES_IDS[i % 3]!

  const nbValide = (i * 7) % 11 // 0..10 étapes pleinement validées
  const retardShift = i % 4 === 0 ? 3 : 0
  const tech = technicien(i)
  const debut = ajouterJours(MAINTENANT, -(nbValide + 1) * 4)

  const records: EtapeRecord[] = ETAPES_MODELE.map((modele) => {
    const idEtape = `${idLogement}-${modele.id}`
    const datePrevue = dateSeule(ajouterJours(debut, (modele.ordre - 1) * 4 - retardShift * 4))
    const base: EtapeRecord = {
      idEtape,
      idLogement,
      idEtapeModele: modele.id,
      statut: 'A_FAIRE',
      datePrevue,
      dateFinDeclaree: null,
      dateValidation: null,
      idAuteurDeclaration: null,
      nomAuteurDeclaration: null,
    }

    const horodateBase = ajouterJours(debut, (modele.ordre - 1) * 4)
    // La gamme est affectée au logement en une fois : toutes les étapes sont
    // créées au même instant, à l'ouverture du logement. Les dater au début
    // prévu de chaque étape donnait des créations futures dans le journal.
    ajouterEvenement(idEtape, null, 'A_FAIRE', debut, { id: 'U-SYS', nom: 'Système' })

    if (modele.ordre <= nbValide) {
      // Étape pleinement avancée : déclarée puis validée (implicite si sans contrôle).
      base.statut = 'VALIDEE'
      const declarant = tech
      const dDecl = ajouterJours(horodateBase, 1)
      base.dateFinDeclaree = dateSeule(dDecl)
      base.idAuteurDeclaration = declarant.id
      base.nomAuteurDeclaration = declarant.nom
      ajouterEvenement(idEtape, 'A_FAIRE', 'EN_COURS', horodateBase, declarant, {
        delaiSynchroMinutes: 35,
      })
      ajouterEvenement(idEtape, 'EN_COURS', 'TERMINEE_DECLAREE', dDecl, declarant, {
        delaiSynchroMinutes: 95,
      })
      const dVal = ajouterJours(dDecl, 1)
      base.dateValidation = dVal.toISOString()
      ajouterEvenement(idEtape, 'TERMINEE_DECLAREE', 'VALIDEE', dVal, {
        id: 'U-CCH',
        nom: 'Chef de chantier',
      })
      return base
    }

    if (modele.ordre === nbValide + 1 && nbValide < ETAPES_MODELE.length) {
      // Étape « courante » : à valider, en cours ou bloquée selon le logement.
      const variante = i % 3
      ajouterEvenement(idEtape, 'A_FAIRE', 'EN_COURS', horodateBase, tech, {
        delaiSynchroMinutes: 20,
      })
      if (variante === 0 && modele.controleRequis) {
        // Déclarée terminée, en attente de contrôle. Seul le premier logement
        // est déclaré par le responsable technique de démonstration
        // (illustration de RG-D11 : il ne peut pas la valider) ; les autres le sont par un technicien et
        // restent validables. Avant, toutes les étapes à valider étaient
        // auto-déclarées : aucune validation n'était possible dans la démo.
        const declarant = i === 0 ? RESPONSABLE_DEMO : tech
        const dDecl = ajouterJours(horodateBase, 1)
        base.statut = 'TERMINEE_DECLAREE'
        base.dateFinDeclaree = dateSeule(dDecl)
        base.idAuteurDeclaration = declarant.id
        base.nomAuteurDeclaration = declarant.nom
        ajouterEvenement(idEtape, 'EN_COURS', 'TERMINEE_DECLAREE', dDecl, declarant, {
          delaiSynchroMinutes: 150,
        })
      } else if (variante === 2) {
        base.statut = 'BLOQUEE'
        ajouterEvenement(idEtape, 'EN_COURS', 'BLOQUEE', ajouterJours(horodateBase, 1), tech, {
          motif: 'MANQUE_MATERIEL',
          commentaire: 'En attente de livraison du ciment.',
          delaiSynchroMinutes: 240,
        })
      } else {
        base.statut = 'EN_COURS'
      }
      return base
    }

    return base
  })

  const statutLogement: StatutLogementDb =
    nbValide >= ETAPES_MODELE.length ? 'LIVRE' : nbValide === 0 ? 'A_VENIR' : 'EN_COURS'

  logements.push({ idLogement, numero, idZone, codeType, statut: statutLogement })
  etapesParLogement.set(idLogement, records)
}

/**
 * Ajoute un logement créé depuis le référentiel de structure. Il n'a encore
 * aucune étape : les étapes naissent de l'application d'une gamme opératoire
 * (référentiel des gammes, étape ultérieure). Il apparaît donc à 0 % dans le
 * suivi d'avancement, ce qui est le comportement attendu.
 */
export function ajouterLogement(record: LogementRecord): void {
  logements.push(record)
  etapesParLogement.set(record.idLogement, [])
}

function modeleDe(idEtapeModele: string): EtapeModeleSeed {
  return ETAPES_MODELE.find((modele) => modele.id === idEtapeModele) ?? ETAPES_MODELE[0]!
}

function libelleZone(idZone: string): string {
  return ZONES.find((zone) => zone.id_zone === idZone)?.nom ?? idZone
}

function estEnRetard(record: EtapeRecord): boolean {
  if (!record.datePrevue) return false
  if (record.statut === 'VALIDEE' || record.statut === 'TERMINEE_DECLAREE') return false
  return new Date(record.datePrevue).getTime() < MAINTENANT.getTime()
}

function versLigneEtape(record: EtapeRecord): LigneEtapeDto {
  const modele = modeleDe(record.idEtapeModele)
  const corps = CORPS_ETAT[modele.corps] ?? { libelle: modele.corps, couleur: '#6c8ebf' }
  const logement = logements.find((l) => l.idLogement === record.idLogement)
  return {
    id_etape: record.idEtape,
    id_logement: record.idLogement,
    numero_logement: logement?.numero ?? record.idLogement,
    libelle_etape: modele.libelle,
    code_corps_etat: modele.corps,
    libelle_corps_etat: corps.libelle,
    couleur_corps_etat: corps.couleur,
    ordre: modele.ordre,
    statut: record.statut,
    date_prevue: record.datePrevue,
    date_fin_declaree: record.dateFinDeclaree,
    date_validation: record.dateValidation,
    poids_effectif: modele.poids.toFixed(3),
    controle_requis: modele.controleRequis,
    en_retard: estEnRetard(record),
    id_auteur_declaration: record.idAuteurDeclaration,
    nom_auteur_declaration: record.nomAuteurDeclaration,
  }
}

function poidsDeclare(record: EtapeRecord): number {
  const modele = modeleDe(record.idEtapeModele)
  return record.statut === 'TERMINEE_DECLAREE' || record.statut === 'VALIDEE' ? modele.poids : 0
}

function poidsValide(record: EtapeRecord): number {
  const modele = modeleDe(record.idEtapeModele)
  return record.statut === 'VALIDEE' ? modele.poids : 0
}

/**
 * Logements d'un chantier vus comme destinations de sortie de stock : la même
 * source que le suivi d'avancement et le référentiel de structure.
 */
export function listerLogementsDestination(idChantier: string): {
  id_logement: string
  numero: string
  libelle_zone: string
  libelle_type: string
}[] {
  const zonesDuChantier = new Set(
    ZONES.filter((zone) => zone.id_chantier === idChantier).map((zone) => zone.id_zone),
  )
  return logements
    .filter((logement) => zonesDuChantier.has(logement.idZone))
    .map((logement) => ({
      id_logement: logement.idLogement,
      numero: logement.numero,
      libelle_zone: libelleZone(logement.idZone),
      libelle_type: TYPES_LOGEMENT[logement.codeType] ?? logement.codeType,
    }))
}

export function construireLignesLogement(): LigneLogementDto[] {
  return logements.map((logement) => {
    const etapes = etapesParLogement.get(logement.idLogement) ?? []
    const declare = etapes.reduce((somme, e) => somme + poidsDeclare(e), 0)
    const valide = etapes.reduce((somme, e) => somme + poidsValide(e), 0)
    return {
      id_logement: logement.idLogement,
      numero: logement.numero,
      libelle_zone: libelleZone(logement.idZone),
      libelle_type: TYPES_LOGEMENT[logement.codeType] ?? logement.codeType,
      statut: logement.statut,
      pourcentage_declare: ((declare / POIDS_TOTAL) * 100).toFixed(3),
      pourcentage_valide: ((valide / POIDS_TOTAL) * 100).toFixed(3),
      nombre_etapes: etapes.length,
      nombre_validees: etapes.filter((e) => e.statut === 'VALIDEE').length,
      nombre_bloquees: etapes.filter((e) => e.statut === 'BLOQUEE').length,
      nombre_en_retard: etapes.filter((e) => estEnRetard(e)).length,
    }
  })
}

export function construireEtapesLogement(idLogement: string): LigneEtapeDto[] {
  const etapes = etapesParLogement.get(idLogement) ?? []
  return etapes.map(versLigneEtape).sort((a, b) => a.ordre - b.ordre)
}

function toutesLesEtapes(): EtapeRecord[] {
  return [...etapesParLogement.values()].flat()
}

/** Une étape du chantier par son identifiant (affectation simulée). */
export function construireEtape(idEtape: string): LigneEtapeDto | undefined {
  const record = toutesLesEtapes().find((etape) => etape.idEtape === idEtape)
  return record ? versLigneEtape(record) : undefined
}

export function construireEtapesAValider(): LigneEtapeDto[] {
  return toutesLesEtapes()
    .filter(
      (record) =>
        record.statut === 'TERMINEE_DECLAREE' && modeleDe(record.idEtapeModele).controleRequis,
    )
    .map(versLigneEtape)
}

export function construireSynthese(): SyntheseAvancementDto {
  const etapes = toutesLesEtapes()
  const totalPoidsChantier = logements.length * POIDS_TOTAL
  const declare = etapes.reduce((somme, e) => somme + poidsDeclare(e), 0)
  const valide = etapes.reduce((somme, e) => somme + poidsValide(e), 0)
  return {
    pourcentage_declare: ((declare / totalPoidsChantier) * 100).toFixed(3),
    pourcentage_valide: ((valide / totalPoidsChantier) * 100).toFixed(3),
    nombre_logements: logements.length,
    nombre_etapes_a_valider: construireEtapesAValider().length,
    nombre_etapes_bloquees: etapes.filter((e) => e.statut === 'BLOQUEE').length,
    nombre_etapes_en_retard: etapes.filter((e) => estEnRetard(e)).length,
  }
}

export function listerEvenementsEtape(idEtape: string): EvenementExecutionDto[] {
  return evenements
    .filter((evenement) => evenement.etape_travaux_id_etape === idEtape)
    .sort((a, b) => b.horodatage_serveur.localeCompare(a.horodatage_serveur))
}

function trouverEtape(idEtape: string): EtapeRecord | undefined {
  return toutesLesEtapes().find((record) => record.idEtape === idEtape)
}

/** Auteur d'une écriture simulée : le compte de la session. */
export type ActeurAvancement = { id: string; nom: string }

/** Issue d'une écriture : l'événement créé, ou le refus au format du serveur. */
export type ResultatAvancement =
  | { ok: true; evenement: EvenementExecutionDto }
  | { ok: false; statut: number; corps: { motif: string; message: string } }

function refus(statut: number, motif: string, message: string): ResultatAvancement {
  return { ok: false, statut, corps: { motif, message } }
}

function dernierEvenement(idEtape: string): ResultatAvancement {
  const evenement = listerEvenementsEtape(idEtape)[0]
  return evenement ? { ok: true, evenement } : refus(404, 'INTROUVABLE', 'Étape introuvable.')
}

/**
 * Valide (ACCEPTE) ou rejette (REFUSE) une étape à contrôle (EF-AVA-06), avec
 * les refus du serveur : 409 si l'étape n'attend pas de contrôle, 403 si le
 * valideur l'a déclarée lui-même (RG-D11).
 */
export function appliquerValidation(
  idEtape: string,
  decision: string,
  motif: string | null,
  valideur: ActeurAvancement,
): ResultatAvancement {
  const record = trouverEtape(idEtape)
  if (!record || record.statut !== 'TERMINEE_DECLAREE') {
    return refus(409, 'DECISION_IMPOSSIBLE', "Cette étape n'attend pas de contrôle.")
  }
  if (record.idAuteurDeclaration === valideur.id) {
    return refus(
      403,
      'SEPARATION_DES_TACHES',
      'Vous avez déclaré cette étape : une autre personne doit la contrôler.',
    )
  }
  const horodatage = new Date()
  if (decision === 'ACCEPTE') {
    record.statut = 'VALIDEE'
    record.dateValidation = horodatage.toISOString()
    ajouterEvenement(idEtape, 'TERMINEE_DECLAREE', 'VALIDEE', horodatage, valideur)
  } else {
    record.statut = 'EN_COURS'
    record.dateFinDeclaree = null
    record.idAuteurDeclaration = null
    record.nomAuteurDeclaration = null
    ajouterEvenement(idEtape, 'TERMINEE_DECLAREE', 'EN_COURS', horodatage, valideur, {
      commentaire: motif,
    })
  }
  return dernierEvenement(idEtape)
}

/**
 * Déclare une étape bloquée (EF-AVA-05) : 409 hors « à faire » / « en cours »,
 * 400 si le motif exige l'article manquant et qu'il n'est pas indiqué (RG-A10).
 */
export function appliquerBlocage(
  idEtape: string,
  codeMotif: string,
  commentaire: string | null,
  idArticle: string | null,
  auteur: ActeurAvancement,
): ResultatAvancement {
  const record = trouverEtape(idEtape)
  if (!record || (record.statut !== 'EN_COURS' && record.statut !== 'A_FAIRE')) {
    return refus(409, 'TRANSITION_IMPOSSIBLE', 'Impossible de bloquer une étape à ce statut.')
  }
  const motif = MOTIFS_BLOCAGE.find(
    (candidat) => candidat.code_motif === codeMotif && candidat.actif,
  )
  if (!motif) {
    return refus(400, 'DONNEE_INVALIDE', "Ce motif de blocage n'existe pas.")
  }
  if (motif.requiert_article && !idArticle) {
    return refus(400, 'DONNEE_INVALIDE', "Indiquez l'article qui manque.")
  }
  const avant = record.statut
  record.statut = 'BLOQUEE'
  ajouterEvenement(idEtape, avant, 'BLOQUEE', new Date(), auteur, {
    motif: codeMotif,
    commentaire,
    article: idArticle,
  })
  return dernierEvenement(idEtape)
}
