/* Un réglage de l'application : saisie, enregistrement, retour à la valeur du serveur. */

import { useState, type FormEvent } from 'react'
import { ArrowCounterClockwise } from '@phosphor-icons/react'
import { Button, FormField, Input, Select, StatusPill, useToast } from '@/components/ui'
import { modifierReglage } from '@/features/admin/api/reglages'
import { verifierSaisie } from '@/features/admin/calculs/reglages'
import {
  aideReglage,
  messageErreur,
  valeurLisible,
} from '@/features/admin/presentation/reglages-libelles'
import type { ReglageApplication } from '@/features/admin/types/reglages'
import { tr } from '@/i18n/tr'

export type LigneReglageProps = {
  reglage: ReglageApplication
  peutModifier: boolean
  onEnregistre: () => void
}

export function LigneReglage({ reglage, peutModifier, onEnregistre }: LigneReglageProps) {
  const { afficherToast } = useToast()
  const [saisie, setSaisie] = useState(reglage.valeur)
  const [erreur, setErreur] = useState<string | undefined>()
  const [enCours, setEnCours] = useState(false)

  const libelle = tr(reglage.libelle)
  const modifie = saisie.trim() !== reglage.valeur

  async function enregistrer(valeur: string | null) {
    setEnCours(true)
    try {
      await modifierReglage(reglage.cle, valeur)
      afficherToast({
        ton: 'succes',
        titre: tr('Réglage enregistré'),
        message: `${libelle} : ${valeurLisible(reglage, valeur ?? reglage.valeurDefaut)}`,
      })
      onEnregistre()
    } catch (echec) {
      setErreur(echec instanceof Error ? echec.message : tr("Le réglage n'a pas été enregistré."))
    } finally {
      setEnCours(false)
    }
  }

  function soumettre(evenement: FormEvent) {
    evenement.preventDefault()
    const probleme = verifierSaisie(reglage, saisie)
    setErreur(probleme ? messageErreur(reglage, probleme) : undefined)
    if (!probleme) {
      void enregistrer(saisie.trim())
    }
  }

  return (
    <form
      onSubmit={soumettre}
      noValidate
      className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
    >
      <FormField
        libelle={libelle}
        aide={aideReglage(reglage)}
        erreur={erreur}
        className="sm:max-w-80 sm:flex-1"
      >
        {(champ) =>
          reglage.type === 'booleen' ? (
            <Select
              {...champ}
              value={saisie}
              disabled={!peutModifier || enCours}
              onChange={(evenement) => setSaisie(evenement.target.value)}
            >
              <option value="true">{tr('Oui')}</option>
              <option value="false">{tr('Non')}</option>
            </Select>
          ) : (
            <div className="flex items-center gap-2">
              <Input
                {...champ}
                type="number"
                min={reglage.minimum ?? undefined}
                max={reglage.maximum ?? undefined}
                invalide={Boolean(erreur)}
                value={saisie}
                disabled={!peutModifier || enCours}
                onChange={(evenement) => setSaisie(evenement.target.value)}
              />
              {reglage.unite && (
                <span className="shrink-0 text-sm text-texte-secondaire">{tr(reglage.unite)}</span>
              )}
            </div>
          )
        }
      </FormField>

      <div className="flex flex-wrap items-center gap-2 sm:justify-end sm:pt-7">
        {reglage.sansEffet && (
          <StatusPill libelle={tr('Pas encore en service')} ton="neutre" taille="sm" />
        )}
        {reglage.personnalise && !modifie && (
          <StatusPill libelle={tr('Modifié')} ton="information" taille="sm" />
        )}
        {peutModifier && modifie && (
          <Button variante="primaire" taille="sm" type="submit" enChargement={enCours}>
            {tr('Enregistrer')}
          </Button>
        )}
        {peutModifier && reglage.personnalise && !modifie && (
          <Button
            variante="discret"
            taille="sm"
            icone={ArrowCounterClockwise}
            disabled={enCours}
            onClick={() => void enregistrer(null)}
          >
            {tr('Rétablir')}
          </Button>
        )}
      </div>
    </form>
  )
}
