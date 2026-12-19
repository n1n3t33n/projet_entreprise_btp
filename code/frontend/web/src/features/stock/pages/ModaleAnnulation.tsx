/*
  Annulation d'un mouvement par contre-mouvement (EF-STK-11, RG-S8).

  Rien ne s'efface : le serveur inscrit un mouvement inverse relié à
  l'original, et les deux restent visibles dans l'historique. Le motif est
  obligatoire ; un refus du serveur (mouvement déjà annulé) s'affiche avec son
  message.
*/

import { useState } from 'react'
import { Button, FormField, Modal, Textarea, useToast } from '@/components/ui'
import { annulerMouvement } from '@/features/stock/api'
import { motifManquant } from '@/features/stock/calculs/decisions'
import { tr } from '@/i18n/tr'
import { messageErreurApi } from '@/lib/api/erreurs'

export type MouvementAAnnuler = {
  uuid: string
  /** Description courte : « Sortie de 12 sacs du 19/12/2026 ». */
  description: string
}

export type ModaleAnnulationProps = {
  mouvement: MouvementAAnnuler | null
  onFermer: () => void
  /** Appelé après l'inscription du contre-mouvement. */
  onAnnule: () => void
}

export function ModaleAnnulation({ mouvement, onFermer, onAnnule }: ModaleAnnulationProps) {
  const { afficherToast } = useToast()
  const [motif, setMotif] = useState('')
  const [motifRequis, setMotifRequis] = useState(false)
  const [enCours, setEnCours] = useState(false)

  function fermer() {
    setMotif('')
    setMotifRequis(false)
    onFermer()
  }

  async function confirmer() {
    if (!mouvement) {
      return
    }
    if (motifManquant(motif, true)) {
      setMotifRequis(true)
      return
    }
    setEnCours(true)
    try {
      await annulerMouvement(mouvement.uuid, motif.trim())
      afficherToast({
        ton: 'succes',
        titre: tr('Mouvement annulé'),
        message: tr('Un contre-mouvement compense l’original ; les deux restent tracés.'),
      })
      fermer()
      onAnnule()
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr("L'annulation n'a pas pu être enregistrée"),
        message: messageErreurApi(erreur),
      })
    } finally {
      setEnCours(false)
    }
  }

  return (
    <Modal
      ouvert={mouvement !== null}
      onFermer={fermer}
      ton="danger"
      titre={tr('Annuler par contre-mouvement')}
      description={mouvement?.description}
      actions={
        <>
          <Button variante="secondaire" onClick={fermer} disabled={enCours}>
            {tr('Fermer')}
          </Button>
          <Button variante="danger" onClick={() => void confirmer()} enChargement={enCours}>
            {tr("Confirmer l'annulation")}
          </Button>
        </>
      }
    >
      <FormField
        libelle={tr('Motif')}
        requis
        aide={motifRequis ? undefined : tr('Pourquoi ce mouvement était-il erroné ?')}
        erreur={motifRequis ? tr("Indiquez le motif de l'annulation.") : undefined}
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
    </Modal>
  )
}
