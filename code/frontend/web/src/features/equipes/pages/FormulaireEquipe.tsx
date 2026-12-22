/*
  Fenêtre de création ou de modification d'une équipe (EF-REF-06). Le code est
  saisi à la création seulement : c'est le repère de l'équipe sur le terrain.
  Une équipe désactivée garde son historique mais ne reçoit plus de membre.
*/

import { useState } from 'react'
import { Button, FormField, Input, Modal, useToast } from '@/components/ui'
import { creerEquipe, modifierEquipe } from '@/features/equipes/api'
import { codeEquipeValide } from '@/features/equipes/calculs/equipes'
import type { Equipe } from '@/features/equipes/types/domaine'
import { messageErreurApi } from '@/lib/api/erreurs'
import { tr } from '@/i18n/tr'

export type FormulaireEquipeProps = {
  /** Équipe à modifier, ou `null` pour en créer une. */
  equipe: Equipe | null
  ouvert: boolean
  onFermer: () => void
  onEnregistree: (equipe: Equipe) => void
}

export function FormulaireEquipe({
  equipe,
  ouvert,
  onFermer,
  onEnregistree,
}: FormulaireEquipeProps) {
  const { afficherToast } = useToast()
  const [code, setCode] = useState(equipe?.code ?? '')
  const [libelle, setLibelle] = useState(equipe?.libelle ?? '')
  const [actif, setActif] = useState(equipe?.actif ?? true)
  const [enCours, setEnCours] = useState(false)

  const creation = equipe === null
  const codeInvalide = creation && code.trim() !== '' && !codeEquipeValide(code)
  const complet = libelle.trim() !== '' && (!creation || codeEquipeValide(code))

  async function enregistrer() {
    setEnCours(true)
    try {
      const enregistree = creation
        ? await creerEquipe({ code: code.trim(), libelle: libelle.trim() })
        : await modifierEquipe(equipe.id, { libelle: libelle.trim(), actif })
      afficherToast({
        ton: 'succes',
        titre: creation ? tr('Équipe créée') : tr('Équipe modifiée'),
        message: enregistree.libelle,
      })
      onEnregistree(enregistree)
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr("L'équipe n'a pas été enregistrée"),
        message: messageErreurApi(erreur),
      })
    } finally {
      setEnCours(false)
    }
  }

  return (
    <Modal
      ouvert={ouvert}
      onFermer={onFermer}
      titre={creation ? tr('Nouvelle équipe') : tr("Modifier l'équipe")}
      actions={
        <>
          <Button onClick={onFermer}>{tr('Annuler')}</Button>
          <Button
            variante="primaire"
            onClick={enregistrer}
            disabled={!complet}
            enChargement={enCours}
          >
            {tr('Enregistrer')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <FormField
          libelle={tr('Code')}
          requis
          aide={
            creation
              ? tr('Lettres, chiffres, « - » ou « _ ». Il ne change plus ensuite.')
              : tr('Le code ne change pas après la création.')
          }
          erreur={codeInvalide ? tr('Lettres, chiffres, « - » ou « _ » seulement.') : undefined}
        >
          {(champ) => (
            <Input
              {...champ}
              value={code}
              maxLength={32}
              lectureSeule={!creation}
              onChange={(evenement) => setCode(evenement.target.value)}
            />
          )}
        </FormField>
        <FormField libelle={tr('Libellé')} requis>
          {(champ) => (
            <Input
              {...champ}
              value={libelle}
              maxLength={120}
              onChange={(evenement) => setLibelle(evenement.target.value)}
            />
          )}
        </FormField>
        {!creation && (
          <label className="flex items-center gap-2 text-sm text-texte">
            <input
              type="checkbox"
              checked={actif}
              onChange={(evenement) => setActif(evenement.target.checked)}
              className="h-4 w-4 accent-sarcelle"
            />
            {tr('Équipe active (elle peut recevoir des membres)')}
          </label>
        )}
      </div>
    </Modal>
  )
}
