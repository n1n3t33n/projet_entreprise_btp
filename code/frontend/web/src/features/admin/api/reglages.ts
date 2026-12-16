/* Appels réseau des réglages de l'application, sur le client axios partagé. */

import axios from 'axios'
import { mapperReglages, type Reglages, type ValeursReglagesDto } from '@/config/reglages'
import type { ReglageApplicationDto } from '@/features/admin/api/reglages-dto'
import type { FamilleReglage, ReglageApplication } from '@/features/admin/types/reglages'
import { http } from '@/lib/api/http'

const CHEMIN = '/parametrage/application'

function mapperReglage(dto: ReglageApplicationDto): ReglageApplication {
  return {
    cle: dto.cle,
    famille: dto.famille.toLowerCase() as FamilleReglage,
    type: dto.type_valeur.toLowerCase() as ReglageApplication['type'],
    valeur: dto.valeur,
    valeurDefaut: dto.valeur_defaut,
    personnalise: dto.personnalise,
    minimum: dto.valeur_min === null ? null : Number(dto.valeur_min),
    maximum: dto.valeur_max === null ? null : Number(dto.valeur_max),
    unite: dto.unite,
    libelle: dto.libelle,
    sansEffet: dto.sans_effet,
  }
}

/** Valeurs utiles au poste de pilotage, lisibles par tout compte connecté. */
export async function chargerValeursReglages(): Promise<Reglages> {
  const reponse = await http.get<ValeursReglagesDto>(`${CHEMIN}/valeurs`)
  return mapperReglages(reponse.data)
}

/** Tous les réglages, pour l'écran d'administration. */
export async function listerReglages(): Promise<ReglageApplication[]> {
  const reponse = await http.get<ReglageApplicationDto[]>(CHEMIN)
  return reponse.data.map(mapperReglage)
}

/** Change un réglage ; `null` revient à la valeur du serveur. */
export async function modifierReglage(cle: string, valeur: string | null): Promise<void> {
  try {
    await http.put(`${CHEMIN}/${cle}`, { valeur })
  } catch (erreur) {
    // Le serveur contrôle les bornes : sa raison est plus utile que le code HTTP.
    const details = axios.isAxiosError(erreur)
      ? (erreur.response?.data as { details?: { valeur?: string[] } } | undefined)?.details
      : undefined
    throw details?.valeur?.[0] ? new Error(details.valeur[0]) : erreur
  }
}
