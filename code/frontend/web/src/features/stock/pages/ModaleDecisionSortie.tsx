/*
  Décision sur une sortie à valider (EF-STK-09) : accepter, ou refuser avec
  un motif (ET-2 « rejeté (motif) »). La sortie est déjà effective (RG-S6 :
  « on ne bloque pas un camion devant le magasin ») ; un refus la signale à
  l'auteur, qui la corrige par contre-mouvement.

  Le motif manquant est signalé sous le champ ; un refus du serveur (auteur
  qui tente de décider, sortie déjà décidée) s'affiche avec son message.
*/

import { useState } from 'react'
import { Button, FormField, Modal, Textarea, useToast } from '@/components/ui'
import { deciderMouvement } from '@/features/stock/api'
import { motifManquant } from '@/features/stock/calculs/decisions'
import type { DecisionValidation } from '@/features/stock/types'
import { tr } from '@/i18n/tr'
import { messageErreurApi } from '@/lib/api/erreurs'

/** Résumé de la sortie, déjà mis en mots par l'écran appelant. */
export type ResumeSortie = {
  uuid: string
  article: string
  quantite: string
  destination: string
  auteur: string
}

export type ModaleDecisionSortieProps = {
  sortie: ResumeSortie | null
  onFermer: () => void
  /** Appelé après une décision enregistrée, pour rafraîchir la liste. */
  onDecidee: () => void
}

export function ModaleDecisionSortie({ sortie, onFermer, onDecidee }: ModaleDecisionSortieProps) {
  const { afficherToast } = useToast()
  const [motif, setMotif] = useState('')
  const [motifRequis, setMotifRequis] = useState(false)
  const [enCours, setEnCours] = useState<DecisionValidation | null>(null)

  function fermer() {
    setMotif('')
    setMotifRequis(false)
    onFermer()
  }

  async function decider(decision: DecisionValidation) {
    if (!sortie) {
      return
    }
    const refus = decision === 'refusee'
    if (motifManquant(motif, refus)) {
      setMotifRequis(true)
      return
    }
    setEnCours(decision)
    try {
      await deciderMouvement(sortie.uuid, decision, motif.trim() === '' ? null : motif.trim())
      afficherToast({
        ton: refus ? 'information' : 'succes',
        titre: refus ? tr('Sortie refusée') : tr('Sortie validée'),
        message: refus
          ? tr("L'auteur est prévenu ; la correction passe par un contre-mouvement.")
          : tr('{0} — décision horodatée et tracée.', { 0: sortie.article }),
      })
      fermer()
      onDecidee()
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr("La décision n'a pas pu être enregistrée"),
        message: messageErreurApi(erreur),
      })
    } finally {
      setEnCours(null)
    }
  }

  return (
    <Modal
      ouvert={sortie !== null}
      onFermer={fermer}
      titre={tr('Décider d’une sortie')}
      description={sortie ? `${sortie.article} · ${sortie.quantite}` : undefined}
      actions={
        <>
          <Button variante="secondaire" onClick={fermer} disabled={enCours !== null}>
            {tr('Fermer')}
          </Button>
          <Button
            variante="danger"
            onClick={() => void decider('refusee')}
            enChargement={enCours === 'refusee'}
            disabled={enCours === 'acceptee'}
          >
            {tr('Refuser')}
          </Button>
          <Button
            variante="primaire"
            onClick={() => void decider('acceptee')}
            enChargement={enCours === 'acceptee'}
            disabled={enCours === 'refusee'}
          >
            {tr('Valider la sortie')}
          </Button>
        </>
      }
    >
      {sortie && (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-texte-secondaire">{tr('Destination')}</dt>
            <dd className="font-medium text-texte">{sortie.destination}</dd>
            <dt className="text-texte-secondaire">{tr('Saisie par')}</dt>
            <dd className="font-medium text-texte">{sortie.auteur}</dd>
          </dl>
          <FormField
            libelle={tr('Motif')}
            aide={motifRequis ? undefined : tr('Obligatoire pour un refus.')}
            erreur={motifRequis ? tr('Indiquez le motif du refus.') : undefined}
          >
            {(champ) => (
              <Textarea
                {...champ}
                rows={3}
                invalide={motifRequis}
                value={motif}
                onChange={(evenement) => {
                  setMotif(evenement.target.value)
                  setMotifRequis(false)
                }}
              />
            )}
          </FormField>
        </div>
      )}
    </Modal>
  )
}
