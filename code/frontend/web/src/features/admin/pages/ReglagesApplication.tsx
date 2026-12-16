/*
  Réglages communs à toute l'application (table `parametre_application`).

  Chaque réglage s'enregistre seul : une erreur sur l'un ne bloque pas les
  autres. Un réglage dont la fonction n'est pas encore en service le dit, pour
  que l'administrateur n'attende pas d'effet immédiat.
*/

import { Gear } from '@phosphor-icons/react'
import { useReglages } from '@/app/reglages-context'
import { Card, ContenuAsynchrone } from '@/components/ui'
import { listerReglages } from '@/features/admin/api/reglages'
import { LigneReglage } from '@/features/admin/pages/LigneReglage'
import { LIBELLE_FAMILLE } from '@/features/admin/presentation/reglages-libelles'
import { FAMILLES_REGLAGE } from '@/features/admin/types/reglages'
import { useRequete } from '@/lib/hooks/useRequete'

export type ReglagesApplicationProps = {
  /** Autorise la modification. Réservé au rôle système, comme la matrice des droits. */
  peutModifier: boolean
}

export function ReglagesApplication({ peutModifier }: ReglagesApplicationProps) {
  const etat = useRequete(listerReglages, [])
  const { rechargerReglages } = useReglages()

  function apresEnregistrement() {
    etat.recharger()
    rechargerReglages()
  }

  return (
    <ContenuAsynchrone etat={etat}>
      {(reglages) => (
        <div className="gap-6 xl:columns-2">
          {FAMILLES_REGLAGE.map((famille) => (
            <Card
              key={famille}
              titre={LIBELLE_FAMILLE[famille]}
              icone={Gear}
              className="mb-6 break-inside-avoid"
            >
              <div className="flex flex-col divide-y divide-bordure">
                {reglages
                  .filter((reglage) => reglage.famille === famille)
                  .map((reglage) => (
                    <LigneReglage
                      // La clé change avec la valeur : la saisie repart de la valeur enregistrée.
                      key={`${reglage.cle}:${reglage.valeur}:${reglage.personnalise}`}
                      reglage={reglage}
                      peutModifier={peutModifier}
                      onEnregistre={apresEnregistrement}
                    />
                  ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </ContenuAsynchrone>
  )
}
