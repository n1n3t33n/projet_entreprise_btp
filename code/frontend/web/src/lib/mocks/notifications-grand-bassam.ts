/*
  Notifications de démonstration, par compte, mutables le temps de la
  session. Chaque rôle reçoit les types auxquels il est abonné sur le serveur
  (migration notifications 0002) : étapes et rapport pour le responsable
  technique, rapport pour la direction, rien pour le commercial.
*/

import type { NotificationDto } from '@/features/notifications/api/dto'
import {
  marquerNotificationsAcquereurLues,
  notificationsAcquereur,
} from '@/lib/mocks/acquereur-grand-bassam'

const ACQUEREUR = 'ACQUEREUR'

/** L'acquéreur reçoit les étapes franchies de son logement (ETAPE_FRANCHIE). */
function notificationsDeLAcquereur(): NotificationDto[] {
  return notificationsAcquereur().map((notification) => ({
    id_notification: notification.id_notification,
    code_type: 'ETAPE_FRANCHIE',
    libelle_type: 'Étape franchie',
    message: `Étape franchie : ${notification.libelle_etape}.`,
    canal: 'APPLICATION',
    date_creation: notification.date_franchissement,
    date_lecture: notification.lue ? notification.date_franchissement : null,
    est_lue: notification.lue,
    id_objet: null,
  }))
}

type Modele = Pick<NotificationDto, 'code_type' | 'libelle_type' | 'message'> & {
  /** Ancienneté, en minutes. */
  il_y_a: number
  lue: boolean
}

const MAINTENANT = Date.parse('2026-12-21T09:00:00.000Z')

const PAR_ROLE: Record<string, Modele[]> = {
  RESPONSABLE_TECHNIQUE: [
    {
      code_type: 'ETAPE_A_CONTROLER',
      libelle_type: 'Étape à contrôler',
      message: 'Carrelage du logement A01 déclaré terminé : contrôle attendu.',
      il_y_a: 25,
      lue: false,
    },
    {
      code_type: 'ETAPE_BLOQUEE',
      libelle_type: 'Étape bloquée',
      message: 'Plomberie du logement B02 est bloquée : Manque de matériel.',
      il_y_a: 140,
      lue: false,
    },
    {
      code_type: 'RAPPORT_HEBDOMADAIRE',
      libelle_type: 'Rapport hebdomadaire',
      message: 'Le rapport de la semaine 2026-W51 est disponible.',
      il_y_a: 60 * 26,
      lue: true,
    },
  ],
  DIRECTION: [
    {
      code_type: 'RAPPORT_HEBDOMADAIRE',
      libelle_type: 'Rapport hebdomadaire',
      message: 'Le rapport de la semaine 2026-W51 est disponible.',
      il_y_a: 60 * 26,
      lue: false,
    },
  ],
}

const parCompte = new Map<string, NotificationDto[]>()

function notificationsDe(idUtilisateur: string, role: string): NotificationDto[] {
  if (role === ACQUEREUR) {
    return notificationsDeLAcquereur()
  }
  const existantes = parCompte.get(idUtilisateur)
  if (existantes) {
    return existantes
  }
  const creees = (PAR_ROLE[role] ?? []).map((modele, index) => {
    const date = new Date(MAINTENANT - modele.il_y_a * 60_000).toISOString()
    return {
      id_notification: `NOT-${idUtilisateur}-${index + 1}`,
      code_type: modele.code_type,
      libelle_type: modele.libelle_type,
      message: modele.message,
      canal: 'APPLICATION',
      date_creation: date,
      date_lecture: modele.lue ? date : null,
      est_lue: modele.lue,
      id_objet: null,
    }
  })
  parCompte.set(idUtilisateur, creees)
  return creees
}

export function listerNotificationsMock(
  idUtilisateur: string,
  role: string,
  limite: number,
): NotificationDto[] {
  return notificationsDe(idUtilisateur, role).slice(0, limite)
}

export function compterNonLuesMock(idUtilisateur: string, role: string): number {
  return notificationsDe(idUtilisateur, role).filter((notification) => !notification.est_lue).length
}

/** Marque lue une notification (ou toutes si `idNotification` est `null`) ; renvoie le nombre traité. */
export function marquerLuesMock(
  idUtilisateur: string,
  role: string,
  idNotification: string | null,
): number {
  if (role === ACQUEREUR) {
    return marquerNotificationsAcquereurLues(idNotification)
  }
  const maintenant = new Date().toISOString()
  let nombre = 0
  const misesAJour = notificationsDe(idUtilisateur, role).map((notification) => {
    const visee = idNotification === null || notification.id_notification === idNotification
    if (!visee || notification.est_lue) {
      return notification
    }
    nombre += 1
    return { ...notification, est_lue: true, date_lecture: maintenant }
  })
  parCompte.set(idUtilisateur, misesAJour)
  return nombre
}
