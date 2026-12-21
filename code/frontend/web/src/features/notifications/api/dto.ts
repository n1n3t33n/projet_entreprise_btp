/*
  Formes servies par l'API des notifications (`domaines/notifications`).
  Ne sortent pas de la couche api.
*/

export type NotificationDto = {
  id_notification: string
  code_type: string
  libelle_type: string
  message: string
  canal: string
  date_creation: string
  date_lecture: string | null
  est_lue: boolean
  id_objet: string | null
}

export type CompteurDto = { non_lues: number }

export type LectureGroupeeDto = { nombre: number }
