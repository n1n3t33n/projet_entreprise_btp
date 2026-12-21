/*
  Appels réseau des notifications (EF-NOT-01) sur le client partagé. Pas de
  connexion permanente (Q-AS) : le compteur est relu à intervalle réglable.
*/

import { http } from '@/lib/api/http'
import type {
  CompteurDto,
  LectureGroupeeDto,
  NotificationDto,
} from '@/features/notifications/api/dto'
import type { Notification } from '@/features/notifications/types'

/** Nombre maximal de notifications affichées dans le panneau. */
export const LIMITE_PANNEAU = 30

function mapperNotification(dto: NotificationDto): Notification {
  return {
    idNotification: dto.id_notification,
    codeType: dto.code_type,
    libelleType: dto.libelle_type,
    message: dto.message,
    dateCreation: dto.date_creation,
    estLue: dto.est_lue,
    idObjet: dto.id_objet,
  }
}

/** Nombre de notifications non lues du compte connecté. */
export async function compterNonLues(): Promise<number> {
  const reponse = await http.get<CompteurDto>('/notifications/compteur')
  return reponse.data.non_lues
}

/** Dernières notifications du compte connecté, les plus récentes d'abord. */
export async function listerNotifications(): Promise<Notification[]> {
  const reponse = await http.get<NotificationDto[]>('/notifications', {
    params: { limite: LIMITE_PANNEAU },
  })
  return reponse.data.map(mapperNotification)
}

/**
 * Événement de fenêtre émis après chaque lecture : la cloche se remet à jour
 * aussitôt, même quand la lecture vient d'un autre écran (espace acquéreur).
 */
export const EVENEMENT_LECTURE_NOTIFICATIONS = 'chantiersync:notifications-lues'

function signalerLecture(): void {
  window.dispatchEvent(new Event(EVENEMENT_LECTURE_NOTIFICATIONS))
}

/** Marque une notification comme lue. */
export async function marquerLue(idNotification: string): Promise<void> {
  await http.post(`/notifications/${idNotification}/lecture`)
  signalerLecture()
}

/** Marque toutes les notifications comme lues ; renvoie le nombre traité. */
export async function marquerToutesLues(): Promise<number> {
  const reponse = await http.post<LectureGroupeeDto>('/notifications/lecture')
  signalerLecture()
  return reponse.data.nombre
}
