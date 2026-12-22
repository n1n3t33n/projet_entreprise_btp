/*
  Règles d'écran du module équipes, hors des composants (aucune logique
  métier dans les vues). Le serveur reste juge : ces règles évitent seulement
  de proposer une action qu'il refuserait.
*/

import type { LigneEtape } from '@/features/avancement/types/vues'
import type { StatutEtape } from '@/features/avancement/types/enums'
import type { CandidatEquipe, MembreEquipe } from '@/features/equipes/types/domaine'

/** Code d'équipe accepté par le serveur : lettres, chiffres, « - » et « _ ». */
const FORME_CODE = /^[A-Za-z0-9_-]{1,32}$/

/** Une étape déclarée ou validée ne s'affecte plus (RG-A6, RG-A8). */
const STATUTS_TERMINES: readonly StatutEtape[] = ['terminee_declaree', 'validee']

export function codeEquipeValide(code: string): boolean {
  return FORME_CODE.test(code.trim())
}

/** Membres dont l'appartenance vaut aujourd'hui : eux seuls reçoivent du travail. */
export function membresEnCours(membres: readonly MembreEquipe[]): MembreEquipe[] {
  return membres.filter((membre) => membre.enCours)
}

/** Candidats qui ne font pas déjà partie de l'équipe (appartenance en cours). */
export function candidatsDisponibles(
  candidats: readonly CandidatEquipe[],
  membres: readonly MembreEquipe[],
): CandidatEquipe[] {
  const presents = new Set(membresEnCours(membres).map((membre) => membre.idUtilisateur))
  return candidats.filter((candidat) => !presents.has(candidat.idUtilisateur))
}

/** Étapes encore affectables d'un logement. */
export function etapesAffectables(etapes: readonly LigneEtape[]): LigneEtape[] {
  return etapes.filter((etape) => !STATUTS_TERMINES.includes(etape.statut))
}

/**
 * Date de fin quand on retire quelqu'un d'une équipe aujourd'hui. La date de
 * fin est incluse : « hier » libère la personne dès aujourd'hui. Arrivée le
 * jour même, elle reste membre jusqu'au soir (la fin ne peut précéder
 * l'arrivée).
 */
export function dateFinRetrait(dateDebut: string, aujourdHui: string): string {
  const hier = new Date(`${aujourdHui}T00:00:00Z`)
  hier.setUTCDate(hier.getUTCDate() - 1)
  const veille = hier.toISOString().slice(0, 10)
  return veille < dateDebut ? dateDebut : veille
}

/** Date du jour au fuseau du poste (AAAA-MM-JJ). */
export function jourLocal(maintenant: Date = new Date()): string {
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0')
  const jour = String(maintenant.getDate()).padStart(2, '0')
  return `${maintenant.getFullYear()}-${mois}-${jour}`
}
