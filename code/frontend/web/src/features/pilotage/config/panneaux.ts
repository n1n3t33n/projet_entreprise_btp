/*
  Panneaux graphiques du tableau de bord, choisis par rôle.

  Les capacités (config/capacites) disent ce qu'un rôle a le DROIT de voir ;
  ce fichier dit ce qui lui est UTILE. Montrer tous les graphiques à tout le
  monde noierait l'information : chaque rôle reçoit les quelques vues qui
  servent ses décisions, sans doublon.

  Choix retenus :
  - Direction (pilotage, décisions) : où en est le chantier (parcours), tient-il
    son rythme (progression dans le temps), quelles zones avancent, et la santé
    du stock. Pas de détail logement par logement ni par métier : c'est le
    travail du responsable technique.
  - Responsable technique (contrôle, déblocage, coordination des métiers) :
    parcours, logements à suivre (frises d'étapes), équilibre des corps d'état
    et logements qui cumulent les difficultés (Venn). Le stock a déjà ses
    indicateurs et ses mouvements sur la page.
  - Commercial, administrateur, acquéreur : aucun panneau ici (le commercial
    voit le parcours sur l'écran Avancement, l'acquéreur dans son espace).

  Garde-fou : un panneau n'est retenu que si le rôle a la capacité qu'il exige,
  même si la table ci-dessous le prévoyait.
*/

import type { Role } from '@/app/role-context'
import type { CapacitesPilotage } from '@/features/pilotage/config/capacites'

export type PanneauPilotage =
  'parcours' | 'logementsASuivre' | 'progression' | 'corpsEtat' | 'zones' | 'venn' | 'stock'

/** Capacité exigée par chaque panneau. */
const CAPACITE_REQUISE: Record<PanneauPilotage, keyof CapacitesPilotage> = {
  parcours: 'peutVoirAvancement',
  logementsASuivre: 'peutVoirAlertes',
  progression: 'peutVoirJournal',
  corpsEtat: 'peutVoirCorpsEtat',
  zones: 'peutVoirAvancement',
  venn: 'peutVoirAlertes',
  stock: 'peutVoirStock',
}

/** Panneaux utiles à chaque rôle, dans l'ordre d'affichage. */
const PANNEAUX_PAR_ROLE: Record<Role, readonly PanneauPilotage[]> = {
  direction: ['parcours', 'progression', 'zones', 'stock'],
  responsable_technique: ['parcours', 'logementsASuivre', 'corpsEtat', 'venn'],
  commercial: [],
  administrateur: [],
  acquereur: [],
  chef_chantier: [],
}

/** Panneaux à afficher pour un rôle, filtrés par ses capacités. */
export function panneauxPilotagePourRole(
  role: Role,
  capacites: CapacitesPilotage,
): ReadonlySet<PanneauPilotage> {
  return new Set(PANNEAUX_PAR_ROLE[role].filter((panneau) => capacites[CAPACITE_REQUISE[panneau]]))
}
