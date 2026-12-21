/*
  Décision sur un écart d'inventaire (matrice 5.2 : responsable technique,
  gestionnaire de stock). Accepter inscrit l'ajustement du stock (au-delà de
  la règle ECART_INVENTAIRE, il attend une seconde validation, RG-S9) ;
  refuser renvoie la ligne au comptage, avec un motif obligatoire.

  Le serveur refuse que le compteur valide son propre écart (RG-D11) : son
  message s'affiche tel quel.
*/

import { useState } from 'react'
import { Button, FormField, Modal, Textarea, useToast } from '@/components/ui'
import { deciderLigneInventaire } from '@/features/stock/api'
import { motifManquant } from '@/features/stock/calculs/decisions'
import type { DecisionValidation } from '@/features/stock/types'
import { tr } from '@/i18n/tr'
import { messageErreurApi } from '@/lib/api/erreurs'

/** Écart examiné, déjà mis en mots par l'écran appelant. */
export type ResumeEcart = {
  idInventaire: string
  idLigne: string
  article: string
  theorique: string
  compte: string
  ecart: string
}

export type ModaleDecisionEcartProps = {
  ecart: ResumeEcart | null
  onFermer: () => void
  /** Appelé après une décision enregistrée, pour rafraîchir la liste. */
  onDecidee: () => void
}

export function ModaleDecisionEcart({ ecart, onFermer, onDecidee }: ModaleDecisionEcartProps) {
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
    if (!ecart) {
      return
    }
    const refus = decision === 'refusee'
    if (motifManquant(motif, refus)) {
      setMotifRequis(true)
      return
    }
    setEnCours(decision)
    try {
      await deciderLigneInventaire(
        ecart.idInventaire,
        ecart.idLigne,
        decision,
        motif.trim() === '' ? null : motif.trim(),
      )
      afficherToast({
        ton: refus ? 'information' : 'succes',
        titre: refus ? tr('Écart refusé') : tr('Écart validé'),
        message: refus
          ? tr('La ligne repart au comptage.')
          : tr('{0} — le stock est ajusté (seconde validation au-delà du seuil).', {
              0: ecart.article,
            }),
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
      ouvert={ecart !== null}
      onFermer={fermer}
      titre={tr('Décider d’un écart d’inventaire')}
      description={ecart ? `${ecart.article} · ${ecart.ecart}` : undefined}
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
            {tr('Valider l’écart')}
          </Button>
        </>
      }
    >
      {ecart && (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-texte-secondaire">{tr('Théorique')}</dt>
            <dd className="font-medium text-texte">{ecart.theorique}</dd>
            <dt className="text-texte-secondaire">{tr('Compté')}</dt>
            <dd className="font-medium text-texte">{ecart.compte}</dd>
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
