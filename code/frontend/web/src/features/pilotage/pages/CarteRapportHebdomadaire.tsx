/*
  Rapport hebdomadaire (EF-DSH-06) sur le tableau de bord : indicateurs de la
  dernière semaine complète et export CSV. Réservé aux comptes qui lisent le
  rapport (direction, responsable technique) : la carte n'est montée que
  pour eux, et ne charge rien sinon.
*/

import { useState } from 'react'
import { Button, Card, ContenuAsynchrone, useToast } from '@/components/ui'
import { chargerRapportHebdomadaire, telechargerRapportCsv } from '@/features/pilotage/api'
import { TableauIndicateurs } from '@/features/pilotage/components/TableauIndicateurs'
import { tr } from '@/i18n/tr'
import { messageErreurApi } from '@/lib/api/erreurs'
import { formatDate } from '@/lib/format'
import { useRequete } from '@/lib/hooks/useRequete'

export function CarteRapportHebdomadaire() {
  const { afficherToast } = useToast()
  const etat = useRequete(chargerRapportHebdomadaire, [])
  const [export_, setExport] = useState(false)
  const rapport = etat.donnees

  async function exporter() {
    if (!rapport?.semaine) {
      return
    }
    setExport(true)
    try {
      await telechargerRapportCsv(rapport.semaine)
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr("L'export n'a pas pu être téléchargé"),
        message: messageErreurApi(erreur),
      })
    } finally {
      setExport(false)
    }
  }

  return (
    <Card
      repere="rapport-hebdomadaire"
      titre={tr('Rapport hebdomadaire')}
      description={
        rapport
          ? tr('Semaine {0} : du {1} au {2}.', {
              0: rapport.semaine ?? '',
              1: formatDate(rapport.du),
              2: formatDate(rapport.au),
            })
          : tr('Dernière semaine complète.')
      }
      actions={
        <Button
          variante="secondaire"
          taille="sm"
          onClick={() => void exporter()}
          enChargement={export_}
          disabled={!rapport}
        >
          {tr('Exporter (CSV)')}
        </Button>
      }
      sansRemplissage
    >
      <ContenuAsynchrone etat={etat} estVide={() => false} compact>
        {(donnees) => (
          <TableauIndicateurs intitule={tr('Rapport hebdomadaire')} lignes={donnees.lignes} />
        )}
      </ContenuAsynchrone>
    </Card>
  )
}
