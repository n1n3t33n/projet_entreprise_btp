/*
  Rapport hebdomadaire et indicateurs d'usage de démonstration, aux rubriques
  que déclarent les domaines du serveur (avancement, stock, synchronisation :
  fichiers `indicateurs.py` de chaque domaine). Valeurs figées, plausibles pour le chantier.
*/

import type { RapportHebdomadaireDto, UsageDto } from '@/features/pilotage/api/dto'

const SEMAINE = '2026-W51'

const RAPPORT: RapportHebdomadaireDto = {
  semaine: SEMAINE,
  du: '2026-12-14',
  au: '2026-12-20',
  lignes: [
    { rubrique: 'Avancement', indicateur: 'Étapes validées dans la période', valeur: 18 },
    { rubrique: 'Avancement', indicateur: 'Étapes bloquées', valeur: 3 },
    { rubrique: 'Avancement', indicateur: 'Étapes en retard', valeur: 5 },
    { rubrique: 'Stock', indicateur: 'Entrées de la période', valeur: 12 },
    { rubrique: 'Stock', indicateur: 'Sorties de la période', valeur: 41 },
    { rubrique: 'Stock', indicateur: 'Sorties en attente de décision', valeur: 2 },
    { rubrique: 'Stock', indicateur: 'Alertes de stock ouvertes', valeur: 4 },
    { rubrique: 'Synchronisation', indicateur: 'Appareils actifs', valeur: 6 },
  ],
}

export function rapportHebdomadaireMock(): RapportHebdomadaireDto {
  return RAPPORT
}

/** Le CSV tel que le serveur l'écrit : point-virgule, marque d'ordre des octets. */
export function rapportCsvMock(): Blob {
  const lignes = RAPPORT.lignes.map((l) => `${l.rubrique};${l.indicateur};${String(l.valeur)}`)
  const texte = `\uFEFFRubrique;Indicateur;Valeur\r\n${lignes.join('\r\n')}\r\n`
  return new Blob([texte], { type: 'text/csv;charset=utf-8' })
}

export function usageMock(jours: number): UsageDto {
  const au = new Date('2026-12-21T00:00:00Z')
  const du = new Date(au.getTime() - (jours - 1) * 86_400_000)
  const facteur = jours / 7
  return {
    du: du.toISOString().slice(0, 10),
    au: au.toISOString().slice(0, 10),
    lignes: [
      {
        rubrique: 'Saisie du stock',
        indicateur: 'Mouvements saisis',
        valeur: Math.round(53 * facteur),
      },
      {
        rubrique: 'Saisie de l’avancement',
        indicateur: 'Étapes déclarées',
        valeur: Math.round(24 * facteur),
      },
      {
        rubrique: 'Saisie de l’avancement',
        indicateur: "Dont déclarées pour le compte d'un autre",
        valeur: Math.round(4 * facteur),
      },
      { rubrique: 'Synchronisation', indicateur: 'Appareils actifs', valeur: 6 },
    ],
  }
}
