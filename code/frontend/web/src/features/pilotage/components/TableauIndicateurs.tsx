/*
  Tableau « rubrique, indicateur, valeur » commun au rapport hebdomadaire et
  aux indicateurs d'usage : la rubrique n'est écrite qu'à sa première ligne,
  pour que le regard suive les groupes.
*/

import { type ColonneTable, Table } from '@/components/ui'
import type { LigneIndicateur } from '@/features/pilotage/types'
import { tr } from '@/i18n/tr'

type LigneAffichee = LigneIndicateur & { cle: string; premiereDeRubrique: boolean }

export type TableauIndicateursProps = {
  intitule: string
  lignes: LigneIndicateur[]
}

export function TableauIndicateurs({ intitule, lignes }: TableauIndicateursProps) {
  const affichees: LigneAffichee[] = lignes.map((ligne, index) => ({
    ...ligne,
    cle: `${ligne.rubrique}-${ligne.indicateur}`,
    premiereDeRubrique: index === 0 || lignes[index - 1]?.rubrique !== ligne.rubrique,
  }))
  const colonnes: ColonneTable<LigneAffichee>[] = [
    {
      cle: 'rubrique',
      entete: tr('Rubrique'),
      largeur: '12rem',
      rendu: (ligne) =>
        ligne.premiereDeRubrique ? (
          <span className="font-semibold text-marine">{ligne.rubrique}</span>
        ) : null,
    },
    { cle: 'indicateur', entete: tr('Indicateur'), rendu: (ligne) => ligne.indicateur },
    {
      cle: 'valeur',
      entete: tr('Valeur'),
      alignement: 'droite',
      rendu: (ligne) => <span className="font-medium tabular-nums">{ligne.valeur}</span>,
    },
  ]
  return (
    <Table
      intitule={intitule}
      colonnes={colonnes}
      lignes={affichees}
      cleLigne={(ligne) => ligne.cle}
      messageVide={tr('Aucun indicateur pour cette période.')}
    />
  )
}
