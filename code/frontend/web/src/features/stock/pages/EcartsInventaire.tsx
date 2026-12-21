/*
  Sous-section « Écarts d'inventaire » de l'écran Stock (EF-STK-08).

  Le comptage se fait sur le terrain ; ici, le responsable technique ou le
  gestionnaire de stock (matrice 5.2) examine chaque ligne comptée et accepte
  l'écart (ajustement du stock) ou le refuse (nouveau comptage). Visible
  seulement avec les permissions d'inventaire (voir config/sous-sections).
*/

import { useState } from 'react'
import { Button, Card, type ColonneTable, EtatErreur, Table } from '@/components/ui'
import { ecartPourcent, lignesAExaminer } from '@/features/stock/calculs/inventaires'
import { ModaleDecisionEcart, type ResumeEcart } from '@/features/stock/pages/ModaleDecisionEcart'
import type { Inventaire, LigneInventaire } from '@/features/stock/types'
import { tr } from '@/i18n/tr'
import { formatDate, formatQuantite } from '@/lib/format'

export type EcartsInventaireProps = {
  inventaires: Inventaire[]
  chargement: boolean
  erreur: string | null
  onReessayer: () => void
  onDecidee: () => void
}

/** Écart signé, avec son pourcentage : « −4 sacs (−2 %) ». */
function libelleEcart(ligne: LigneInventaire): string {
  if (ligne.ecart === null) {
    return '—'
  }
  const signe = ligne.ecart > 0 ? '+' : ''
  const pourcent = ecartPourcent(ligne)
  const quantite = `${signe}${formatQuantite(ligne.ecart, ligne.codeUnite)}`
  return pourcent === null ? quantite : `${quantite} (${signe}${pourcent} %)`
}

function resumer(inventaire: Inventaire, ligne: LigneInventaire): ResumeEcart {
  return {
    idInventaire: inventaire.idInventaire,
    idLigne: ligne.idLigne,
    article: ligne.designation,
    theorique: formatQuantite(ligne.quantiteTheorique, ligne.codeUnite),
    compte:
      ligne.quantiteComptee === null ? '—' : formatQuantite(ligne.quantiteComptee, ligne.codeUnite),
    ecart: libelleEcart(ligne),
  }
}

export function EcartsInventaire({
  inventaires,
  chargement,
  erreur,
  onReessayer,
  onDecidee,
}: EcartsInventaireProps) {
  const [examine, setExamine] = useState<ResumeEcart | null>(null)

  function colonnes(inventaire: Inventaire): ColonneTable<LigneInventaire>[] {
    return [
      {
        cle: 'article',
        entete: tr('Article'),
        rendu: (ligne) => (
          <span>
            <span className="font-medium text-marine">{ligne.designation}</span>
            <span className="block text-xs text-texte-secondaire">{ligne.codeArticle}</span>
          </span>
        ),
      },
      {
        cle: 'theorique',
        entete: tr('Théorique'),
        alignement: 'droite',
        rendu: (ligne) => formatQuantite(ligne.quantiteTheorique, ligne.codeUnite),
      },
      {
        cle: 'compte',
        entete: tr('Compté'),
        alignement: 'droite',
        rendu: (ligne) =>
          ligne.quantiteComptee === null
            ? '—'
            : formatQuantite(ligne.quantiteComptee, ligne.codeUnite),
      },
      {
        cle: 'ecart',
        entete: tr('Écart'),
        alignement: 'droite',
        rendu: (ligne) => (
          <span className={ligne.ecart ? 'font-medium text-texte' : 'text-texte-secondaire'}>
            {libelleEcart(ligne)}
          </span>
        ),
      },
      {
        cle: 'action',
        entete: '',
        alignement: 'droite',
        largeur: '9rem',
        rendu: (ligne) => (
          <Button
            variante="secondaire"
            taille="sm"
            onClick={() => setExamine(resumer(inventaire, ligne))}
          >
            {tr('Examiner')}
          </Button>
        ),
      },
    ]
  }

  if (erreur) {
    return (
      <Card titre={tr('Écarts d’inventaire')}>
        <EtatErreur message={erreur} onReessayer={onReessayer} compact />
      </Card>
    )
  }

  return (
    <>
      {inventaires.length === 0 ? (
        <Card
          titre={tr('Écarts d’inventaire')}
          description={tr('Les comptages faits sur le terrain attendent ici leur validation.')}
        >
          <p className="text-sm text-texte-secondaire">
            {chargement ? tr('Chargement…') : tr('Aucun inventaire en attente de validation.')}
          </p>
        </Card>
      ) : (
        inventaires.map((inventaire) => (
          <Card
            key={inventaire.idInventaire}
            titre={tr('Inventaire du {0} · {1}', {
              0: formatDate(inventaire.dateDebut),
              1: inventaire.libelleMagasin,
            })}
            description={tr(
              'Accepter ajuste le stock ; refuser renvoie la ligne au comptage. Celui qui a compté ne valide pas.',
            )}
            sansRemplissage
          >
            <Table
              intitule={tr('Écarts d’inventaire')}
              colonnes={colonnes(inventaire)}
              lignes={lignesAExaminer(inventaire)}
              cleLigne={(ligne) => ligne.idLigne}
              chargement={chargement}
              messageVide={tr('Toutes les lignes de cet inventaire sont traitées.')}
            />
          </Card>
        ))
      )}
      <ModaleDecisionEcart
        ecart={examine}
        onFermer={() => setExamine(null)}
        onDecidee={onDecidee}
      />
    </>
  )
}
