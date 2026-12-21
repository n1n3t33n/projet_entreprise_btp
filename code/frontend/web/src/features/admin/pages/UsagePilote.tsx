/*
  Usage du pilote (EF-DSH-07) : saisies de stock et d'avancement,
  synchronisation des appareils, sur une période au choix. Sert à
  l'administrateur à juger l'adoption de l'outil, sans donnée métier
  détaillée (matrice 5.2) : uniquement des comptes agrégés.
*/

import { useState } from 'react'
import { Card, ContenuAsynchrone, FilterPill } from '@/components/ui'
import { chargerUsage, PERIODES_USAGE, TableauIndicateurs } from '@/features/pilotage'
import { tr } from '@/i18n/tr'
import { formatDate } from '@/lib/format'
import { useRequete } from '@/lib/hooks/useRequete'

export function UsagePilote() {
  const [jours, setJours] = useState<number>(PERIODES_USAGE[0])
  const etat = useRequete(() => chargerUsage(jours), [jours])
  const usage = etat.donnees

  return (
    <Card
      titre={tr('Usage du pilote')}
      description={
        usage
          ? tr('Du {0} au {1}.', { 0: formatDate(usage.du), 1: formatDate(usage.au) })
          : tr('Saisies et synchronisations sur la période choisie.')
      }
      actions={
        <div className="flex gap-2" role="group" aria-label={tr('Période')}>
          {PERIODES_USAGE.map((periode) => (
            <FilterPill
              key={periode}
              actif={jours === periode}
              onBasculer={() => setJours(periode)}
              libelle={tr('{0} jours', { 0: periode })}
            />
          ))}
        </div>
      }
      sansRemplissage
    >
      <ContenuAsynchrone etat={etat} estVide={() => false} compact>
        {(donnees) => (
          <TableauIndicateurs intitule={tr('Usage du pilote')} lignes={donnees.lignes} />
        )}
      </ContenuAsynchrone>
    </Card>
  )
}
