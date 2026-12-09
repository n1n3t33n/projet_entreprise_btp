/*
  Graphiques et parcours des étapes du tableau de bord, composés selon le rôle.

  Le contenu suit les capacités du module pilotage (config/capacites) :
  - direction et responsable technique : parcours complet, logements à suivre,
    répartition, courbe dans le temps, radar par corps d'état, zones, Venn des
    logements à surveiller, niveaux de stock ;
  - commercial : avancement simplifié (parcours sans contrôle, répartition,
    zones), sans stock, sans journal, sans détail par corps d'état.

  Les données déjà chargées par la page lui sont passées ; seules la synthèse
  (étapes à contrôler) et le journal (courbe) sont chargés ici, et uniquement
  pour les rôles qui y ont droit.
*/

import {
  ChartDonut,
  ChartLine,
  Intersect,
  Package,
  Path,
  Polygon,
  Rows,
} from '@phosphor-icons/react'
import {
  CarteGraphique,
  DiagrammeVenn,
  GraphiqueAnneau,
  GraphiqueBarres,
  GraphiqueCourbe,
  GraphiqueRadar,
  type EnsembleVenn,
} from '@/components/graphiques'
import { Card, ContenuAsynchrone, EtatVide, IndicateurAttente } from '@/components/ui'
import { obtenirSynthese } from '@/features/avancement/api'
import { chargerJournal } from '@/features/pilotage/api'
import { logementsASuivre } from '@/features/pilotage/calculs/priorites'
import {
  repartitionEtapes,
  repartitionStock,
  totalParts,
} from '@/features/pilotage/calculs/repartitions'
import { cumulParJour, mesuresAvancement } from '@/features/pilotage/calculs/series'
import { calculerVenn, ENSEMBLES_LOGEMENTS } from '@/features/pilotage/calculs/venn'
import { FluxEtapes } from '@/features/pilotage/components/FluxEtapes'
import { LogementsASuivre } from '@/features/pilotage/components/LogementsASuivre'
import type { CapacitesPilotage } from '@/features/pilotage/config/capacites'
import {
  APPARENCE_ENSEMBLE,
  APPARENCE_GROUPE_ETAPES,
  APPARENCE_GROUPE_STOCK,
  SERIES_AVANCEMENT,
  SERIES_CUMUL,
} from '@/features/pilotage/presentation/graphiques'
import {
  FILTRES_JOURNAL_VIDES,
  type AvancementAgrege,
  type SyntheseStock,
} from '@/features/pilotage/types'
import { formatJourCourt, formatPourcentage } from '@/lib/format'
import type { EtatRequete } from '@/lib/hooks/useRequete'
import { useRequete } from '@/lib/hooks/useRequete'
import { tr } from '@/i18n/tr'

type Etat<T> = EtatRequete<T> & { recharger: () => void }

type GraphiquesPilotageProps = {
  capacites: CapacitesPilotage
  chantier: Etat<AvancementAgrege | null>
  zones: Etat<AvancementAgrege[]>
  corps: Etat<AvancementAgrege[]>
  logements: Etat<AvancementAgrege[]>
  stock: Etat<SyntheseStock | null>
}

const LIEN_AVANCEMENT = '/avancement'

async function rien<T>(valeur: T): Promise<T> {
  return valeur
}

const pourcentage = (valeur: number) => `${valeur} %`

/** Barres : « validé » en premier, la légende suit l'ordre des barres. */
const SERIES_BARRES = [...SERIES_AVANCEMENT].reverse()

export function GraphiquesPilotage({
  capacites,
  chantier,
  zones,
  corps,
  logements,
  stock,
}: GraphiquesPilotageProps) {
  // « À contrôler » n'est ouvert qu'aux rôles qui voient les alertes.
  const synthese = useRequete(
    () => (capacites.peutVoirAlertes ? obtenirSynthese() : rien(null)),
    [capacites.peutVoirAlertes],
  )
  const journal = useRequete(
    () => (capacites.peutVoirJournal ? chargerJournal(FILTRES_JOURNAL_VIDES) : rien([])),
    [capacites.peutVoirJournal],
  )

  const nombreAControler = capacites.peutVoirAlertes
    ? (synthese.donnees?.nombreEtapesAValider ?? null)
    : null
  // Si la synthèse échoue, le parcours s'affiche quand même, sans le palier
  // « à contrôler » (les étapes concernées restent dans « à faire ou en cours »).
  const attendSynthese =
    capacites.peutVoirAlertes && (synthese.statut === 'attente' || synthese.statut === 'chargement')
  const cumul = cumulParJour(journal.donnees ?? [])

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="titre-parcours" className="grid items-start gap-4 xl:grid-cols-5">
        <Card
          titre={<span id="titre-parcours">{tr('Parcours des étapes')}</span>}
          description={tr(
            'Où en sont les étapes du chantier dans leur cycle : de la réalisation au contrôle, jusqu’à la validation.',
          )}
          icone={Path}
          niveauTitre={2}
          className={capacites.peutVoirAlertes ? 'xl:col-span-3' : 'xl:col-span-5'}
        >
          <ContenuAsynchrone
            etat={chantier}
            estVide={(donnees) => donnees === null || donnees.nombreEtapes === 0}
            vide={<EtatVide titre={tr('Aucune étape planifiée sur ce chantier.')} compact />}
            compact
          >
            {(donnees) =>
              !donnees ? null : attendSynthese ? (
                <IndicateurAttente actif compact />
              ) : (
                <FluxEtapes
                  parts={repartitionEtapes(donnees, nombreAControler)}
                  lienDetail={LIEN_AVANCEMENT}
                />
              )
            }
          </ContenuAsynchrone>
        </Card>

        {capacites.peutVoirAlertes && (
          <Card
            titre={tr('Logements à suivre')}
            description={tr(
              'Les plus urgents d’abord : blocages, puis retards, puis contrôles en attente.',
            )}
            icone={Rows}
            niveauTitre={2}
            className="xl:col-span-2"
          >
            <ContenuAsynchrone etat={logements} compact estVide={() => false}>
              {(donnees) => (
                <LogementsASuivre
                  logements={logementsASuivre(donnees)}
                  lienDetail={LIEN_AVANCEMENT}
                />
              )}
            </ContenuAsynchrone>
          </Card>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-3" aria-label={tr('Graphiques d’avancement')}>
        <RepartitionEtapes chantier={chantier} nombreAControler={nombreAControler} />

        {capacites.peutVoirJournal ? (
          <CarteGraphique
            titre={tr('Progression dans le temps')}
            description={tr(
              'Cumul des fins d’étapes déclarées et des étapes validées, jour après jour.',
            )}
            icone={ChartLine}
            legende={SERIES_CUMUL}
            className="lg:col-span-2"
            tableau={{
              entetes: [tr('Jour'), tr('Fins déclarées'), tr('Étapes validées')],
              lignes: cumul.map((point) => [
                formatJourCourt(point.jour),
                point.declarees,
                point.validees,
              ]),
            }}
          >
            <ContenuAsynchrone
              etat={journal}
              vide={<EtatVide titre={tr('Aucune étape déclarée pour l’instant.')} compact />}
              estVide={() => cumul.length === 0}
              compact
            >
              {() => (
                <GraphiqueCourbe
                  donnees={cumul}
                  cleAbscisse="jour"
                  series={SERIES_CUMUL}
                  formatAbscisse={formatJourCourt}
                />
              )}
            </ContenuAsynchrone>
          </CarteGraphique>
        ) : (
          <AvancementZones zones={zones} className="lg:col-span-2" />
        )}
      </section>

      {capacites.peutVoirCorpsEtat && (
        <section
          className="grid gap-4 lg:grid-cols-2"
          aria-label={tr('Avancement par métier et par zone')}
        >
          <CarteGraphique
            titre={tr('Équilibre des corps d’état')}
            description={tr(
              'Diagramme de Kiviat : plus la surface est grande, plus les métiers sont avancés.',
            )}
            icone={Polygon}
            legende={SERIES_AVANCEMENT}
            tableau={{
              entetes: [tr("Corps d'état"), tr('Validé'), tr('Déclaré')],
              lignes: mesuresAvancement(corps.donnees ?? []).map((mesure) => [
                mesure.libelle,
                pourcentage(mesure.valide),
                pourcentage(mesure.declare),
              ]),
            }}
          >
            <ContenuAsynchrone etat={corps} compact>
              {(donnees) => (
                <GraphiqueRadar
                  donnees={mesuresAvancement(donnees)}
                  cleAxe="libelle"
                  series={SERIES_AVANCEMENT}
                />
              )}
            </ContenuAsynchrone>
          </CarteGraphique>
          <AvancementZones zones={zones} />
        </section>
      )}

      {(capacites.peutVoirAlertes || capacites.peutVoirStock) && (
        <section className="grid gap-4 lg:grid-cols-2" aria-label={tr('Points d’attention')}>
          {capacites.peutVoirAlertes && <VennLogements logements={logements} />}
          {capacites.peutVoirStock && <NiveauxStock stock={stock} />}
        </section>
      )}
    </div>
  )
}

function RepartitionEtapes({
  chantier,
  nombreAControler,
}: {
  chantier: Etat<AvancementAgrege | null>
  nombreAControler: number | null
}) {
  const parts = chantier.donnees ? repartitionEtapes(chantier.donnees, nombreAControler) : []
  const legende = parts.map((part) => ({
    cle: part.cle,
    libelle: APPARENCE_GROUPE_ETAPES[part.cle].libelle,
    couleur: APPARENCE_GROUPE_ETAPES[part.cle].couleur,
    valeur: String(part.valeur),
    nombre: part.valeur,
  }))

  return (
    <CarteGraphique
      titre={tr('Répartition des étapes')}
      description={tr('Chaque étape du chantier comptée une seule fois, selon son état.')}
      icone={ChartDonut}
      legende={legende}
      tableau={{
        entetes: [tr('État'), tr('Étapes')],
        lignes: legende.map((element) => [element.libelle, element.nombre]),
      }}
    >
      <ContenuAsynchrone
        etat={chantier}
        estVide={(donnees) => donnees === null || donnees.nombreEtapes === 0}
        compact
      >
        {(donnees) =>
          donnees ? (
            <GraphiqueAnneau
              parts={legende}
              valeurCentre={formatPourcentage(donnees.pourcentageValide)}
              libelleCentre={tr('validé ({0} étapes)', { 0: totalParts(parts) })}
            />
          ) : null
        }
      </ContenuAsynchrone>
    </CarteGraphique>
  )
}

function AvancementZones({
  zones,
  className,
}: {
  zones: Etat<AvancementAgrege[]>
  className?: string
}) {
  const mesures = mesuresAvancement(zones.donnees ?? [])
  return (
    <CarteGraphique
      titre={tr('Avancement par zone')}
      description={tr('Part validée et part déclarée de chaque zone du chantier.')}
      icone={Rows}
      legende={SERIES_BARRES}
      className={className}
      tableau={{
        entetes: [tr('Zone'), tr('Validé'), tr('Déclaré')],
        lignes: mesures.map((mesure) => [
          mesure.libelle,
          pourcentage(mesure.valide),
          pourcentage(mesure.declare),
        ]),
      }}
    >
      <ContenuAsynchrone
        etat={zones}
        vide={<EtatVide titre={tr('Aucune zone déclarée sur ce chantier.')} compact />}
        compact
      >
        {(donnees) => (
          <GraphiqueBarres
            donnees={mesuresAvancement(donnees)}
            cleLibelle="libelle"
            series={SERIES_BARRES}
            maximum={100}
            formatValeur={pourcentage}
          />
        )}
      </ContenuAsynchrone>
    </CarteGraphique>
  )
}

function VennLogements({ logements }: { logements: Etat<AvancementAgrege[]> }) {
  const charge = logements.donnees !== null
  const venn = calculerVenn(logements.donnees ?? [])
  const ensembles = ENSEMBLES_LOGEMENTS.map<EnsembleVenn>((cle) => ({
    cle,
    libelle: APPARENCE_ENSEMBLE[cle].libelle,
    couleur: APPARENCE_ENSEMBLE[cle].couleur,
    taille: venn.tailles[cle],
  }))

  return (
    <CarteGraphique
      titre={tr('Logements à surveiller')}
      description={tr(
        'Diagramme de Venn : les recoupements désignent les logements qui cumulent plusieurs difficultés. « Déclaré non validé » : le terrain a annoncé plus que ce qui est validé.',
      )}
      icone={Intersect}
      legende={
        charge
          ? ensembles.map((ensemble) => ({ ...ensemble, valeur: String(ensemble.taille) }))
          : undefined
      }
      tableau={
        charge
          ? {
              entetes: [tr('Situation'), tr('Logements')],
              lignes: venn.regions
                .filter((region) => region.logements.length > 0)
                .map((region) => [
                  region.ensembles.map((cle) => APPARENCE_ENSEMBLE[cle].libelle).join(' + '),
                  region.logements.join(', '),
                ]),
            }
          : undefined
      }
    >
      <ContenuAsynchrone etat={logements} compact>
        {() => (
          <div className="flex flex-col gap-2">
            <DiagrammeVenn
              ensembles={[ensembles[0]!, ensembles[1]!, ensembles[2]!]}
              regions={venn.regions.map((region) => ({
                ensembles: region.ensembles,
                elements: region.logements,
              }))}
            />
            <p className="text-xs text-texte-secondaire">
              {tr('{0} logement(s) sans difficulté signalée.', { 0: venn.sansProbleme })}
            </p>
          </div>
        )}
      </ContenuAsynchrone>
    </CarteGraphique>
  )
}

function NiveauxStock({ stock }: { stock: Etat<SyntheseStock | null> }) {
  const parts = stock.donnees ? repartitionStock(stock.donnees) : []
  const legende = parts.map((part) => ({
    cle: part.cle,
    libelle: APPARENCE_GROUPE_STOCK[part.cle].libelle,
    couleur: APPARENCE_GROUPE_STOCK[part.cle].couleur,
    valeur: String(part.valeur),
    nombre: part.valeur,
  }))

  return (
    <CarteGraphique
      titre={tr('Niveaux de stock')}
      description={tr('Articles suivis, du plus urgent au plus confortable.')}
      icone={Package}
      legende={legende}
      tableau={{
        entetes: [tr('Niveau'), tr('Articles')],
        lignes: legende.map((element) => [element.libelle, element.nombre]),
      }}
    >
      <ContenuAsynchrone
        etat={stock}
        estVide={(donnees) => donnees === null || donnees.nombreArticles === 0}
        vide={<EtatVide titre={tr('Aucun article suivi.')} compact />}
        compact
      >
        {(donnees) =>
          donnees ? (
            <GraphiqueAnneau
              parts={legende}
              valeurCentre={String(donnees.nombreArticles)}
              libelleCentre={tr('articles suivis')}
            />
          ) : null
        }
      </ContenuAsynchrone>
    </CarteGraphique>
  )
}
