/*
  Réglages de l'application servis par l'API (table `parametre_application`).

  L'administrateur les modifie dans Administration → Réglages. Le poste de
  pilotage ne lit ici que ceux dont il se sert ; les valeurs de repli valent
  avant la connexion, ou si le serveur ne répond pas.
*/

/** Réponse de `GET /parametrage/application/valeurs` (valeurs en texte). */
export type ValeursReglagesDto = Partial<Record<string, string>>

export type Reglages = {
  /** Durée d'affichage d'un message bref, en millisecondes. */
  dureeToastMs: number
  /** Nombre de lignes par page dans les listes principales. */
  lignesParPage: number
  /** Intervalle d'actualisation du compteur de notifications, en millisecondes. */
  intervalleNotificationsMs: number
}

export const REGLAGES_PAR_DEFAUT: Reglages = {
  dureeToastMs: 5000,
  lignesParPage: 12,
  intervalleNotificationsMs: 60_000,
}

/** Entier strictement positif, ou la valeur de repli si le texte est inutilisable. */
function entierPositif(texte: string | undefined, repli: number): number {
  const valeur = Number(texte)
  return Number.isInteger(valeur) && valeur > 0 ? valeur : repli
}

export function mapperReglages(dto: ValeursReglagesDto): Reglages {
  const repliSecondes = REGLAGES_PAR_DEFAUT.dureeToastMs / 1000
  return {
    dureeToastMs: entierPositif(dto.message_bref_s, repliSecondes) * 1000,
    lignesParPage: entierPositif(dto.lignes_par_page, REGLAGES_PAR_DEFAUT.lignesParPage),
    intervalleNotificationsMs:
      entierPositif(
        dto.compteur_notifications_s,
        REGLAGES_PAR_DEFAUT.intervalleNotificationsMs / 1000,
      ) * 1000,
  }
}
