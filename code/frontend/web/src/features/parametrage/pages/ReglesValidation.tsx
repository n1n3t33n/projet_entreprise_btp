/*
  Règles de validation — consultation et édition (EF-REF-08).

  Chaque règle est rendue sous forme lisible : « <événement> : <champ>
  <opérateur> <seuil> » et, le cas échéant, le délai associé.
*/

import { useMemo, useState } from 'react'
import { PencilSimple, Plus, ShieldCheck } from '@phosphor-icons/react'
import { useReglages } from '@/app/reglages-context'
import {
  Button,
  Card,
  EtatErreur,
  KpiCard,
  StatusPill,
  Table,
  type ColonneTable,
} from '@/components/ui'
import { PageListe } from '@/components/templates'
import { listerRegles } from '@/features/parametrage/api'
import { FormulaireRegle } from '@/features/parametrage/pages/FormulaireRegle'
import { LIBELLE_EVENEMENT, SYMBOLE_OPERATEUR } from '@/features/parametrage/presentation/libelles'
import { useRequete } from '@/lib/hooks/useRequete'
import type { RegleValidation } from '@/features/parametrage/types'
import { tr } from '@/i18n/tr'

export type ReglesValidationProps = {
  peutEditer: boolean
}

/** Expression lisible de la condition d'une règle. */
function conditionLisible(regle: RegleValidation): string {
  const parties: string[] = [regle.champTeste]
  if (regle.valeurSeuil !== null) {
    parties.push(SYMBOLE_OPERATEUR[regle.operateur], String(regle.valeurSeuil))
  }
  if (regle.delaiHeures !== null) {
    parties.push(tr('· délai {0} h', { 0: regle.delaiHeures }))
  }
  return parties.join(' ')
}

export function ReglesValidation({ peutEditer }: ReglesValidationProps) {
  const { lignesParPage } = useReglages()
  const reglesEtat = useRequete(listerRegles, [])
  const [ouvert, setOuvert] = useState(false)
  const [editee, setEditee] = useState<RegleValidation | null>(null)

  const regles = useMemo(() => reglesEtat.donnees ?? [], [reglesEtat.donnees])

  function ouvrirCreation() {
    setEditee(null)
    setOuvert(true)
  }

  function ouvrirModification(regle: RegleValidation) {
    setEditee(regle)
    setOuvert(true)
  }

  const colonnes: ColonneTable<RegleValidation>[] = [
    {
      cle: 'evenement',
      entete: tr('Événement'),
      triable: true,
      valeurTri: (regle) => LIBELLE_EVENEMENT[regle.typeEvenement],
      rendu: (regle) => (
        <StatusPill
          libelle={LIBELLE_EVENEMENT[regle.typeEvenement]}
          ton="information"
          taille="sm"
        />
      ),
    },
    {
      cle: 'condition',
      entete: tr('Condition'),
      rendu: (regle) => <span className="font-medium text-texte">{conditionLisible(regle)}</span>,
    },
  ]

  if (peutEditer) {
    colonnes.push({
      cle: 'action',
      entete: '',
      alignement: 'droite',
      largeur: '7rem',
      rendu: (regle) => (
        <Button
          variante="discret"
          taille="sm"
          icone={PencilSimple}
          onClick={() => ouvrirModification(regle)}
        >
          {tr('Modifier')}
        </Button>
      ),
    })
  }

  if (reglesEtat.statut === 'erreur') {
    return (
      <Card>
        <EtatErreur message={reglesEtat.erreur} onReessayer={reglesEtat.recharger} compact />
      </Card>
    )
  }

  const chargement = reglesEtat.statut === 'chargement' || reglesEtat.statut === 'attente'

  return (
    <>
      <PageListe
        titre={tr('Règles de validation')}
        description={tr('Conditions appliquées aux événements du chantier')}
        lectureSeule={!peutEditer}
        actions={
          peutEditer ? (
            <Button variante="primaire" icone={Plus} onClick={ouvrirCreation}>
              {tr('Nouvelle règle')}
            </Button>
          ) : undefined
        }
        indicateurs={
          <KpiCard
            libelle={tr('Règles')}
            valeur={regles.length}
            icone={ShieldCheck}
            accent="marine"
          />
        }
      >
        <Table
          intitule={tr('Règles de validation')}
          colonnes={colonnes}
          lignes={regles}
          cleLigne={(regle) => regle.id}
          chargement={chargement}
          parPage={lignesParPage}
          messageVide={tr('Aucune règle de validation définie.')}
        />
      </PageListe>

      {peutEditer && (
        <FormulaireRegle
          ouvert={ouvert}
          onFermer={() => setOuvert(false)}
          regle={editee}
          onEnregistre={() => reglesEtat.recharger()}
        />
      )}
    </>
  )
}
