/*
  Rapport hebdomadaire (EF-DSH-06) et indicateurs d'usage du pilote
  (EF-DSH-07) : calculés à la demande par le serveur, en lignes « rubrique,
  indicateur, valeur » — les mêmes que les colonnes du CSV.
*/

import { http } from '@/lib/api/http'
import type { LigneIndicateurDto } from '@/features/pilotage/api/dto'
import type { RapportHebdomadaireDto, UsageDto } from '@/features/pilotage/api/dto'
import type { LigneIndicateur, TableauIndicateurs } from '@/features/pilotage/types'

/** Périodes proposées pour l'usage, en jours (le serveur accepte 1 à 90). */
export const PERIODES_USAGE = [7, 30, 90] as const

function mapperLigne(dto: LigneIndicateurDto): LigneIndicateur {
  const valeur = dto.valeur
  return {
    rubrique: dto.rubrique,
    indicateur: dto.indicateur,
    valeur:
      typeof valeur === 'number'
        ? valeur.toLocaleString('fr-FR')
        : valeur === null || valeur === undefined
          ? '—'
          : String(valeur),
  }
}

/** Rapport de la dernière semaine complète (lundi au dimanche). */
export async function chargerRapportHebdomadaire(): Promise<TableauIndicateurs> {
  const reponse = await http.get<RapportHebdomadaireDto>('/pilotage/rapport-hebdomadaire')
  const { semaine, du, au, lignes } = reponse.data
  return { semaine, du, au, lignes: lignes.map(mapperLigne) }
}

/** Télécharge le rapport d'une semaine en CSV (séparateur « ; », ouvrable dans un tableur). */
export async function telechargerRapportCsv(semaine: string): Promise<void> {
  const reponse = await http.get<Blob>('/pilotage/rapport-hebdomadaire', {
    params: { semaine, export: 'csv' },
    responseType: 'blob',
  })
  const url = URL.createObjectURL(reponse.data)
  const lien = document.createElement('a')
  lien.href = url
  lien.download = `rapport-${semaine}.csv`
  lien.click()
  URL.revokeObjectURL(url)
}

/** Indicateurs d'usage du pilote sur les `jours` derniers jours. */
export async function chargerUsage(jours: number): Promise<TableauIndicateurs> {
  const reponse = await http.get<UsageDto>('/pilotage/usage', { params: { jours } })
  const { du, au, lignes } = reponse.data
  return { semaine: null, du, au, lignes: lignes.map(mapperLigne) }
}
