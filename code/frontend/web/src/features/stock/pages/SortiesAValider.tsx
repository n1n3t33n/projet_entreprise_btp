/*
  Sous-section « Sorties à valider » de l'écran Stock (EF-STK-09).

  Liste les sorties qui ont déclenché une règle de validation (RG-S6) et
  attendent une décision ; « Examiner » ouvre la décision. Une sortie saisie
  par l'utilisateur lui-même reste visible mais sans bouton : une autre
  personne doit décider (RG-D11, `calculs/decisions`). Visible seulement avec
  la permission de valider (voir config/sous-sections).
*/

import { useState } from 'react'
import { useReglages } from '@/app/reglages-context'
import { Button, Card, type ColonneTable, EtatErreur, StatusPill, Table } from '@/components/ui'
import { etatDecision } from '@/features/stock/calculs/decisions'
import {
  ModaleDecisionSortie,
  type ResumeSortie,
} from '@/features/stock/pages/ModaleDecisionSortie'
import {
  LIBELLE_STATUT_VALIDATION,
  TON_STATUT_VALIDATION,
} from '@/features/stock/presentation/libelles'
import type { LigneStock, LogementDestination, MouvementStock } from '@/features/stock/types'
import { tr } from '@/i18n/tr'
import { formatDateHeure, formatQuantite } from '@/lib/format'

export type SortiesAValiderProps = {
  mouvements: MouvementStock[]
  chargement: boolean
  erreur: string | null
  onReessayer: () => void
  /** Pour nommer l'article et son unité. */
  lignes: LigneStock[]
  /** Pour nommer la destination. */
  logements: LogementDestination[]
  /** Utilisateur connecté : il ne décide pas de ses propres saisies. */
  idUtilisateur: string
  onDecidee: () => void
}

type LigneSortie = { mouvement: MouvementStock; resume: ResumeSortie }

/** Met une sortie en mots, à partir des listes déjà chargées par l'écran. */
function resumer(
  mouvement: MouvementStock,
  lignes: LigneStock[],
  logements: LogementDestination[],
): ResumeSortie {
  const article = lignes.find((ligne) => ligne.idArticle === mouvement.idArticle)
  const logement = logements.find((candidat) => candidat.idLogement === mouvement.idLogement)
  return {
    uuid: mouvement.uuid,
    article: article?.designation ?? tr('Article inconnu'),
    quantite: formatQuantite(mouvement.quantiteSaisie, article?.uniteLibelle),
    destination: logement?.libelle ?? '—',
    auteur: mouvement.nomAuteur,
  }
}

export function SortiesAValider({
  mouvements,
  chargement,
  erreur,
  onReessayer,
  lignes,
  logements,
  idUtilisateur,
  onDecidee,
}: SortiesAValiderProps) {
  const { lignesParPage } = useReglages()
  const [examinee, setExaminee] = useState<ResumeSortie | null>(null)
  const lignesSorties: LigneSortie[] = mouvements.map((mouvement) => ({
    mouvement,
    resume: resumer(mouvement, lignes, logements),
  }))

  const colonnes: ColonneTable<LigneSortie>[] = [
    {
      cle: 'date',
      entete: tr('Saisie le'),
      largeur: '10rem',
      rendu: ({ mouvement }) => formatDateHeure(mouvement.dateOperation),
      triable: true,
      valeurTri: ({ mouvement }) => mouvement.dateOperation,
    },
    {
      cle: 'article',
      entete: tr('Article'),
      rendu: ({ resume }) => (
        <span>
          <span className="font-medium text-marine">{resume.article}</span>
          <span className="block text-xs text-texte-secondaire">{resume.destination}</span>
        </span>
      ),
    },
    {
      cle: 'quantite',
      entete: tr('Quantité'),
      alignement: 'droite',
      rendu: ({ resume }) => resume.quantite,
    },
    {
      cle: 'auteur',
      entete: tr('Saisie par'),
      rendu: ({ resume }) => resume.auteur,
    },
    {
      cle: 'statut',
      entete: tr('Statut'),
      rendu: ({ mouvement }) => (
        <StatusPill
          taille="sm"
          ton={TON_STATUT_VALIDATION[mouvement.statutValidation]}
          libelle={LIBELLE_STATUT_VALIDATION[mouvement.statutValidation]}
        />
      ),
    },
    {
      cle: 'action',
      entete: '',
      alignement: 'droite',
      largeur: '9rem',
      rendu: ({ mouvement, resume }) => {
        const etat = etatDecision(mouvement, idUtilisateur)
        if (etat === 'auteur') {
          return <span className="text-xs text-texte-secondaire">{tr('Votre saisie')}</span>
        }
        return etat === 'possible' ? (
          <Button variante="secondaire" taille="sm" onClick={() => setExaminee(resume)}>
            {tr('Examiner')}
          </Button>
        ) : null
      },
    },
  ]

  return (
    <>
      <Card
        titre={tr('Sorties à valider')}
        description={tr(
          'Sorties au-delà d’une règle de validation : déjà effectives, elles attendent une décision.',
        )}
        sansRemplissage
      >
        {erreur ? (
          <EtatErreur message={erreur} onReessayer={onReessayer} compact />
        ) : (
          <Table
            intitule={tr('Sorties à valider')}
            colonnes={colonnes}
            lignes={lignesSorties}
            cleLigne={({ mouvement }) => mouvement.uuid}
            chargement={chargement}
            triInitial={{ cle: 'date', sens: 'asc' }}
            parPage={lignesParPage}
            messageVide={tr('Aucune sortie en attente de validation.')}
          />
        )}
      </Card>
      <ModaleDecisionSortie
        sortie={examinee}
        onFermer={() => setExaminee(null)}
        onDecidee={onDecidee}
      />
    </>
  )
}
