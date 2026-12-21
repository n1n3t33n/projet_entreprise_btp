/*
  Appels réseau des inventaires (EF-STK-08, SQ-4), sur le client partagé.

  Le comptage se fait sur le terrain (mobile). Le poste de pilotage valide les
  écarts : accepter inscrit l'ajustement (à valider une seconde fois au-delà de
  la règle ECART_INVENTAIRE, RG-S9) ; refuser renvoie la ligne au comptage.
  Le serveur refuse (403) que le compteur valide son propre écart (RG-D11).
*/

import { http } from '@/lib/api/http'
import type { DecisionValidation, Inventaire } from '@/features/stock/types'
import type { InventaireDto } from '@/features/stock/api/dto'
import { decisionVersDb, mapperInventaire } from '@/features/stock/api/mapping'

/** Inventaires du périmètre de l'utilisateur dont le comptage attend une validation. */
export async function listerInventairesAValider(): Promise<Inventaire[]> {
  const reponse = await http.get<InventaireDto[]>('/inventaires')
  return reponse.data
    .map(mapperInventaire)
    .filter((inventaire) => inventaire.statut === 'a_valider')
}

/** Un inventaire et ses lignes. */
export async function lireInventaire(idInventaire: string): Promise<Inventaire> {
  const reponse = await http.get<InventaireDto>(`/inventaires/${idInventaire}`)
  return mapperInventaire(reponse.data)
}

/** Accepte ou refuse l'écart d'une ligne (motif obligatoire au refus). */
export async function deciderLigneInventaire(
  idInventaire: string,
  idLigne: string,
  decision: DecisionValidation,
  motif: string | null,
): Promise<Inventaire> {
  const reponse = await http.post<InventaireDto>(
    `/inventaires/${idInventaire}/lignes/${idLigne}/validation`,
    { decision: decisionVersDb(decision), motif },
  )
  return mapperInventaire(reponse.data)
}

/** Inventaires à valider, chacun avec ses lignes (un appel de détail par inventaire). */
export async function listerInventairesAValiderDetailles(): Promise<Inventaire[]> {
  const inventaires = await listerInventairesAValider()
  return Promise.all(inventaires.map((inventaire) => lireInventaire(inventaire.idInventaire)))
}
