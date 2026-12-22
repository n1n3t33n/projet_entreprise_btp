/*
  Libellés d'affichage du journal d'audit.

  La liste des actions connues sert à la fois à nommer l'action dans le tableau
  et à alimenter le filtre « type d'action ». Une action inconnue de cette table
  (ajoutée plus tard côté serveur) reste affichée telle quelle, en clair, plutôt
  que de faire échouer le rendu.
*/

import type { TonStatut } from '@/components/ui'
import { tr } from '@/i18n/tr'

/** Actions d'administration tracées (forme domaine, minuscule). */
export const LIBELLE_ACTION_AUDIT: Record<string, string> = {
  // Actions tracées par le serveur (identite/constantes.py, RG-D9).
  connexion: tr('Connexion'),
  echec_connexion: tr('Échec de connexion'),
  deconnexion: tr('Déconnexion'),
  enrolement_appareil: tr("Enrôlement d'appareil"),
  revocation_appareil: tr("Révocation d'appareil"),
  creation_compte: tr('Création de compte'),
  modification_compte: tr('Modification de compte'),
  desactivation_compte: tr('Désactivation de compte'),
  modification_droits: tr('Modification des droits'),
  modification_reglage: tr("Modification d'un réglage"),
  import_csv: tr('Import CSV'),
  // Équipes (EF-REF-06) : la composition ouvre la déclaration pour l'équipe (RG-A9).
  creation_equipe: tr("Création d'une équipe"),
  modification_equipe: tr("Modification d'une équipe"),
  ajout_membre_equipe: tr("Ajout d'un membre à une équipe"),
  modification_membre_equipe: tr("Modification d'un membre d'équipe"),
}

/** Tonalité de la pastille d'action : la révocation est signalée en danger. */
export const TON_ACTION_AUDIT: Record<string, TonStatut> = {
  connexion: 'neutre',
  echec_connexion: 'alerte',
  deconnexion: 'neutre',
  enrolement_appareil: 'succes',
  desactivation_compte: 'alerte',
  revocation_appareil: 'danger',
  creation_compte: 'succes',
  modification_compte: 'information',
  modification_droits: 'information',
  modification_reglage: 'information',
  import_csv: 'information',
  creation_equipe: 'succes',
  modification_equipe: 'information',
  ajout_membre_equipe: 'succes',
  modification_membre_equipe: 'information',
}

/** Libellé d'une action, repli sur le code en clair si l'action est inconnue. */
export function libelleAction(action: string): string {
  return LIBELLE_ACTION_AUDIT[action] ?? action
}

/** Tonalité d'une action, neutre par défaut. */
export function tonAction(action: string): TonStatut {
  return TON_ACTION_AUDIT[action] ?? 'neutre'
}
