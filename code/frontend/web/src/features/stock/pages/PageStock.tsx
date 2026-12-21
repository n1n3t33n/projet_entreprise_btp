/*
  Écran /stock du poste de pilotage : point d'entrée du module.

  Orchestre les écrans du module :
  - la liste des articles du magasin (onglet « Articles »), sous le bandeau
    des alertes ouvertes ;
  - la fiche article en tiroir (seuils, historique, annulation) ;
  - les formulaires d'entrée et de sortie, en modale ;
  - l'arborescence magasins / familles (onglet « Magasins & familles ») ;
  - les sorties à valider (onglet réservé au droit de valider) ;
  - les écarts d'inventaire à valider (onglet réservé aux droits
    d'inventaire : responsable technique, gestionnaire de stock).

  Il porte l'état partagé entre ces écrans — le magasin courant, les données
  chargées, le filtre, la fiche ouverte, les modales — et applique le filtrage
  par les capacités, tirées des permissions d'API de la session. Les composants enfants reçoivent données et
  rappels par propriétés : ils ne chargent rien eux-mêmes, hormis l'historique
  et l'arborescence, qui ont leur propre cycle.
*/

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { lireSelectionStock, parametresStock } from '@/features/stock/calculs/selection'
import { typesSaisissables } from '@/features/stock/calculs/types-mouvement'
import { Card, EtatErreur, Tabs } from '@/components/ui'
import { useSession } from '@/app/session-context'
import {
  listerAlertesStock,
  listerInventairesAValiderDetailles,
  listerLogementsChantier,
  listerMagasins,
  listerMouvementsAValider,
  listerStockMagasin,
  listerTypesMouvement,
} from '@/features/stock/api'
import { estLectureSeule } from '@/features/stock/config/capacites'
import { useCapacitesStock } from '@/features/stock/hooks/useCapacitesStock'
import { useRequete } from '@/lib/hooks/useRequete'
import { ArborescenceMagasins } from '@/features/stock/pages/ArborescenceMagasins'
import { BandeauAlertes } from '@/features/stock/pages/BandeauAlertes'
import { EcartsInventaire } from '@/features/stock/pages/EcartsInventaire'
import { FicheArticleTiroir } from '@/features/stock/pages/FicheArticleTiroir'
import { FormulaireEntree } from '@/features/stock/pages/FormulaireEntree'
import { FormulaireSortie } from '@/features/stock/pages/FormulaireSortie'
import { ListeArticlesStock } from '@/features/stock/pages/ListeArticlesStock'
import { SortiesAValider } from '@/features/stock/pages/SortiesAValider'
import type {
  AlerteSeuil,
  FiltreStock,
  Inventaire,
  LigneStock,
  LogementDestination,
  MouvementStock,
} from '@/features/stock/types'
import { tr } from '@/i18n/tr'
import { useSousSection } from '@/lib/hooks/useSousSection'

type FiltreLocal = Omit<FiltreStock, 'niveau'>
const FILTRE_INITIAL: FiltreLocal = { recherche: '', codeFamille: 'toutes' }

export function PageStock() {
  const capacites = useCapacitesStock()
  const { session } = useSession()

  const { actif: onglet, changer: setOnglet, onglets } = useSousSection('stock')
  // Le niveau retenu vit dans l'adresse : un indicateur de stock y mène
  // directement (liste déjà filtrée), et l'adresse se partage telle quelle.
  const [parametres, setParametres] = useSearchParams()
  const [filtreLocal, setFiltreLocal] = useState<FiltreLocal>(FILTRE_INITIAL)
  const filtre: FiltreStock = { ...filtreLocal, niveau: lireSelectionStock(parametres) }

  function changerFiltre({ niveau, ...local }: FiltreStock) {
    setFiltreLocal(local)
    if (niveau !== filtre.niveau) {
      setParametres(parametresStock(niveau))
    }
  }
  const [ligneFiche, setLigneFiche] = useState<LigneStock | null>(null)
  const [modaleEntree, setModaleEntree] = useState(false)
  const [modaleSortie, setModaleSortie] = useState(false)

  const magasinsEtat = useRequete(listerMagasins, [])
  const magasin = magasinsEtat.donnees?.[0] ?? null
  const idMagasin = magasin?.idMagasin ?? ''

  const stockEtat = useRequete(
    () => (idMagasin ? listerStockMagasin(idMagasin) : Promise.resolve<LigneStock[]>([])),
    [idMagasin],
  )
  const typesEtat = useRequete(listerTypesMouvement, [])
  const idChantier = magasin?.idChantier ?? ''
  const logementsEtat = useRequete(
    () =>
      idChantier ? listerLogementsChantier(idChantier) : Promise.resolve<LogementDestination[]>([]),
    [idChantier],
  )

  const alertesEtat = useRequete(
    () => (capacites.peutConsulter ? listerAlertesStock() : Promise.resolve<AlerteSeuil[]>([])),
    [capacites.peutConsulter],
  )
  // La file des sorties à valider n'est demandée qu'à l'ouverture de son onglet.
  const ongletValidation = onglet === 'a-valider' && capacites.peutValider
  const aValiderEtat = useRequete(
    () => (ongletValidation ? listerMouvementsAValider() : Promise.resolve<MouvementStock[]>([])),
    [ongletValidation],
  )

  // Les écarts d'inventaire ne sont demandés qu'à l'ouverture de leur onglet.
  const ongletEcarts = onglet === 'ecarts' && capacites.peutValiderEcarts
  const ecartsEtat = useRequete(
    () => (ongletEcarts ? listerInventairesAValiderDetailles() : Promise.resolve<Inventaire[]>([])),
    [ongletEcarts],
  )

  function apresMouvement() {
    stockEtat.recharger()
    alertesEtat.recharger()
  }

  function apresDecision() {
    aValiderEtat.recharger()
    alertesEtat.recharger()
  }

  const lignes = stockEtat.donnees ?? []
  const types = typesEtat.donnees ?? []
  const typesEntree = typesSaisissables(types, 'entree')
  const typesSortie = typesSaisissables(types, 'sortie')
  const chargement =
    magasinsEtat.statut === 'chargement' || stockEtat.statut === 'chargement' || magasin === null

  if (!capacites.peutConsulter) {
    return (
      <Card titre={tr('Accès non autorisé')}>
        <p className="text-sm text-texte-secondaire">
          {tr("Ce rôle n'a pas accès au stock du poste de pilotage.")}
        </p>
      </Card>
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Tabs
        repere="vues-stock"
        intitule={tr('Vues du stock')}
        actif={onglet}
        onChanger={setOnglet}
        onglets={onglets}
      >
        {ongletEcarts ? (
          <EcartsInventaire
            inventaires={ecartsEtat.donnees ?? []}
            chargement={ecartsEtat.statut !== 'succes' && ecartsEtat.statut !== 'erreur'}
            erreur={ecartsEtat.statut === 'erreur' ? ecartsEtat.erreur : null}
            onReessayer={ecartsEtat.recharger}
            onDecidee={() => {
              ecartsEtat.recharger()
              stockEtat.recharger()
              alertesEtat.recharger()
            }}
          />
        ) : onglet === 'a-valider' && capacites.peutValider ? (
          <SortiesAValider
            mouvements={aValiderEtat.donnees ?? []}
            chargement={aValiderEtat.statut !== 'succes' && aValiderEtat.statut !== 'erreur'}
            erreur={aValiderEtat.statut === 'erreur' ? aValiderEtat.erreur : null}
            onReessayer={aValiderEtat.recharger}
            lignes={lignes}
            logements={logementsEtat.donnees ?? []}
            idUtilisateur={session?.utilisateur.id ?? ''}
            onDecidee={apresDecision}
          />
        ) : onglet === 'articles' ? (
          stockEtat.statut === 'erreur' ? (
            <Card>
              <EtatErreur message={stockEtat.erreur} onReessayer={stockEtat.recharger} compact />
            </Card>
          ) : (
            <div className="flex flex-col gap-4">
              <BandeauAlertes
                alertes={alertesEtat.donnees}
                erreur={alertesEtat.statut === 'erreur' ? alertesEtat.erreur : null}
                onReessayer={alertesEtat.recharger}
                peutValider={capacites.peutValider}
              />
              <ListeArticlesStock
                lignes={lignes}
                chargement={chargement}
                magasinLibelle={magasin?.libelle ?? '…'}
                chantierLibelle={magasin?.libelleChantier ?? ''}
                filtre={filtre}
                onFiltre={changerFiltre}
                lectureSeule={estLectureSeule(capacites)}
                peutSaisir={capacites.peutSaisir}
                onNouvelleEntree={() => setModaleEntree(true)}
                onNouvelleSortie={() => setModaleSortie(true)}
                onVoirFiche={setLigneFiche}
              />
            </div>
          )
        ) : (
          <ArborescenceMagasins />
        )}
      </Tabs>

      <FicheArticleTiroir
        ligne={ligneFiche}
        idMagasin={idMagasin}
        capacites={capacites}
        onFermer={() => setLigneFiche(null)}
        onMiseAJour={apresMouvement}
      />

      {capacites.peutSaisir && (
        <>
          <FormulaireEntree
            ouvert={modaleEntree}
            onFermer={() => setModaleEntree(false)}
            idMagasin={idMagasin}
            articles={lignes}
            typesEntree={typesEntree}
            onEnregistre={apresMouvement}
          />
          <FormulaireSortie
            ouvert={modaleSortie}
            onFermer={() => setModaleSortie(false)}
            idMagasin={idMagasin}
            articles={lignes}
            typesSortie={typesSortie}
            logements={logementsEtat.donnees ?? []}
            onEnregistre={apresMouvement}
          />
        </>
      )}
    </div>
  )
}
