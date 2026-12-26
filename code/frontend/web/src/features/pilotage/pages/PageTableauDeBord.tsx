/*
  Écran /tableau-de-bord : vue de pilotage, en lecture seule.

  Couvre quatre exigences :
  - EF-DSH-01 : avancement global par chantier, zone et logement, en
    pourcentage pondéré déclaré et validé (RG-A6).
  - EF-DSH-02 : détail du même avancement par corps d'état.
  - EF-DSH-04 : vue du stock — niveaux, alertes, mouvements récents (RG-S5).
  - EF-DSH-05 : retards et blocages (RG-A8).
  - EF-DSH-06 : rapport hebdomadaire, avec export CSV, pour les comptes qui
    le lisent.

  Aucune action n'est proposée ici, par construction : le tableau de bord
  observe. Une correction se fait dans ltr('écran d')avancement, qui crée un
  nouvel événement, conformément à RG-A5.

  Chaque section n'est demandée au serveur que si le rôle y a droit : les
  crochets de chargement sont conditionnés par les capacités du rôle, de sorte
  qu'un commercial ne provoque aucun appel vers les données de stock.

  LIMITE CONNUE, assumée et signalée : EF-DSH-04 demande aussi « la dernière
  synchronisation par appareil » (RG-Y7, alerte au-delà de 24 h). Le
  référentiel des appareils ntr('existe pas encore — il relève d')EF-ADM-03. La
  carte de stock le dit explicitement plutôt que d'afficher une valeur
  inventée.
*/

import { useState } from 'react'
import {
  Buildings,
  ClipboardText,
  Clock,
  HardHat,
  Package,
  Prohibit,
  Warning,
  WarningOctagon,
} from '@phosphor-icons/react'
import {
  Card,
  ContenuAsynchrone,
  EtatErreur,
  JaugeProgression,
  KpiCard,
  StatusPill,
  Table,
  Tabs,
} from '@/components/ui'
import type { ColonneTable } from '@/components/ui'
import { EnTetePage } from '@/components/templates'
import {
  chargerAlertesEtapes,
  chargerAvancementChantier,
  chargerAvancementParCorpsEtat,
  chargerAvancementParLogement,
  chargerAvancementParZone,
  chargerMouvementsRecents,
  chargerSyntheseStock,
} from '@/features/pilotage/api'
import { GraphiquesPilotage } from '@/features/pilotage/components/GraphiquesPilotage'
import { TableauAgregats } from '@/features/pilotage/components/TableauAgregats'
import {
  useCapacitesPilotage,
  usePanneauxPilotage,
} from '@/features/pilotage/hooks/useCapacitesPilotage'
import {
  libelleSens,
  LIBELLE_NIVEAU_STOCK,
  LIBELLE_STATUT_ETAPE,
  TON_NIVEAU_STOCK,
  TON_STATUT_ETAPE,
} from '@/features/pilotage/presentation/libelles'
import { voitTableauAdministration } from '@/features/admin/calculs/tableau-administration'
import { TableauAdministration } from '@/features/admin/pages/TableauAdministration'
import type { AlerteEtape, MouvementRecent } from '@/features/pilotage/types'
import { useRequete } from '@/lib/hooks/useRequete'
import { formatDate, formatDateHeure, formatQuantite } from '@/lib/format'
import { tr } from '@/i18n/tr'
import { IllustrationChantier } from '@/components/illustrations'
import { useDroits } from '@/app/droits-context'
import { usePeut } from '@/features/auth/hooks/usePeut'
import { CarteRapportHebdomadaire } from '@/features/pilotage/pages/CarteRapportHebdomadaire'
import { lienAvancement } from '@/features/avancement/calculs/selection'
import { lienStock } from '@/features/stock/calculs/selection'

type Groupement = 'zone' | 'corpsEtat' | 'logement'

/** Requête vide, utilisée quand le rôle n'a pas accès à une section. */
async function aucuneDonnee<T>(valeur: T): Promise<T> {
  return valeur
}

export function PageTableauDeBord() {
  const capacites = useCapacitesPilotage()
  const panneaux = usePanneauxPilotage()
  // Un indicateur ne devient lien que si le rôle a le droit d'ouvrir l'écran visé.
  const { ecranAutorise } = useDroits()
  const peut = usePeut()
  const versAvancement = ecranAutorise('avancement')
  // La file de validation n'est ouverte qu'aux comptes qui valident (matrice 5.2).
  const versFileValidation = versAvancement && peut('api.etapes.valider')
  const versStock = ecranAutorise('stock')
  const [groupement, setGroupement] = useState<Groupement>('zone')

  const chantierEtat = useRequete(
    () => (capacites.peutVoirAvancement ? chargerAvancementChantier() : aucuneDonnee(null)),
    [capacites.peutVoirAvancement],
  )
  const zonesEtat = useRequete(
    () => (capacites.peutVoirAvancement ? chargerAvancementParZone() : aucuneDonnee([])),
    [capacites.peutVoirAvancement],
  )
  const logementsEtat = useRequete(
    () => (capacites.peutVoirAvancement ? chargerAvancementParLogement() : aucuneDonnee([])),
    [capacites.peutVoirAvancement],
  )
  const corpsEtat = useRequete(
    () => (capacites.peutVoirCorpsEtat ? chargerAvancementParCorpsEtat() : aucuneDonnee([])),
    [capacites.peutVoirCorpsEtat],
  )
  const alertesEtat = useRequete(
    () => (capacites.peutVoirAlertes ? chargerAlertesEtapes() : aucuneDonnee([])),
    [capacites.peutVoirAlertes],
  )
  const stockEtat = useRequete(
    () => (capacites.peutVoirStock ? chargerSyntheseStock() : aucuneDonnee(null)),
    [capacites.peutVoirStock],
  )
  const mouvementsEtat = useRequete(
    () => (capacites.peutVoirStock ? chargerMouvementsRecents(8) : aucuneDonnee([])),
    [capacites.peutVoirStock],
  )

  const chantier = chantierEtat.donnees
  const stock = stockEtat.donnees
  const alertes = alertesEtat.donnees ?? []

  if (!capacites.peutVoirAvancement) {
    // L'administrateur n'a pas de données métier : son tableau de bord résume
    // les accès (arbitrage du 2026-12-20).
    if (voitTableauAdministration(peut)) return <TableauAdministration />
    return (
      <Card titre={tr('Accès non autorisé')}>
        <p className="text-sm text-texte-secondaire">
          {tr("Ce rôle n'a pas accès aux indicateurs de pilotage du chantier.")}
        </p>
      </Card>
    )
  }

  const onglets = [
    { id: 'zone', libelle: tr('Par zone'), icone: Buildings },
    ...(capacites.peutVoirCorpsEtat
      ? [{ id: 'corpsEtat', libelle: tr("Par corps d'état"), icone: HardHat }]
      : []),
    { id: 'logement', libelle: tr('Par logement'), icone: Buildings },
  ]

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <EnTetePage
        titre={tr('Tableau de bord')}
        description={tr('Chantier de Grand-Bassam — vue de pilotage, lecture seule')}
        niveauTitre={1}
        etiquette={
          chantier ? (
            <StatusPill
              libelle={tr('Calculé le {0}', { 0: formatDate(chantier.dateCalcul) })}
              ton="neutre"
              taille="sm"
            />
          ) : undefined
        }
      />

      <Card
        repere="avancement-global"
        titre={tr('Avancement du chantier')}
        description={tr(
          'Pourcentage pondéré par les poids des étapes : part validée au premier plan, part déclarée en arrière-plan.',
        )}
      >
        {/* Pas de jauge à 0 % pendant le chargement : la valeur n'est pas encore connue. */}
        <div className="flex items-center gap-6">
          <div className="min-w-0 flex-1">
            <ContenuAsynchrone etat={chantierEtat} estVide={(donnees) => donnees === null} compact>
              {(donnees) =>
                donnees ? (
                  <JaugeProgression
                    valeur={donnees.pourcentageValide}
                    valeurSecondaire={donnees.pourcentageDeclare}
                    libelleValeur={tr('Validé')}
                    libelleValeurSecondaire={tr('Déclaré')}
                  />
                ) : null
              }
            </ContenuAsynchrone>
          </div>
          <IllustrationChantier className="hidden w-40 shrink-0 md:block" />
        </div>
      </Card>

      <div data-visite="chiffres-cles" className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard
          libelle={tr('Étapes validées')}
          valeur={chantier ? `${chantier.nombreValidees} / ${chantier.nombreEtapes}` : '—'}
          icone={ClipboardText}
          accent="marine"
          chargement={chantierEtat.statut === 'chargement'}
          lien={versAvancement ? lienAvancement() : undefined}
        />
        <KpiCard
          libelle={tr('Reste à contrôler')}
          valeur={
            chantier
              ? `${(chantier.pourcentageDeclare - chantier.pourcentageValide).toFixed(1)} %`
              : '—'
          }
          icone={ClipboardText}
          accent="or"
          chargement={chantierEtat.statut === 'chargement'}
          lien={versFileValidation ? lienAvancement({ vue: 'a-valider' }) : undefined}
          libelleLien={versFileValidation ? tr('Ouvrir la file de validation') : undefined}
        />
        <KpiCard
          libelle={tr('Étapes en retard')}
          valeur={chantier?.nombreEnRetard ?? '—'}
          icone={Clock}
          accent="or"
          chargement={chantierEtat.statut === 'chargement'}
          lien={versAvancement ? lienAvancement({ logements: 'en-retard' }) : undefined}
          libelleLien={tr('Logements concernés')}
        />
        <KpiCard
          libelle={tr('Étapes bloquées')}
          valeur={chantier?.nombreBloquees ?? '—'}
          icone={Prohibit}
          accent="danger"
          chargement={chantierEtat.statut === 'chargement'}
          lien={versAvancement ? lienAvancement({ logements: 'bloques' }) : undefined}
          libelleLien={tr('Logements concernés')}
        />
      </div>

      <GraphiquesPilotage
        panneaux={panneaux}
        capacites={capacites}
        chantier={chantierEtat}
        zones={zonesEtat}
        corps={corpsEtat}
        logements={logementsEtat}
        stock={stockEtat}
      />

      <Card
        titre={tr('Avancement détaillé')}
        description={tr(
          'Même règle de calcul à chaque niveau : somme des poids des étapes terminées sur la somme des poids du périmètre.',
        )}
        sansRemplissage
      >
        <Tabs
          intitule={tr('Niveau de regroupement')}
          actif={groupement}
          onChanger={(id) => setGroupement(id as Groupement)}
          onglets={onglets}
        >
          {groupement === 'zone' && (
            <TableauAgregats
              intitule={tr('Avancement par zone')}
              enteteCible={tr('Zone')}
              lignes={zonesEtat.donnees ?? []}
              chargement={zonesEtat.statut === 'chargement'}
              messageVide={tr('Aucune zone déclarée sur ce chantier.')}
            />
          )}
          {groupement === 'corpsEtat' && (
            <TableauAgregats
              intitule={tr("Avancement par corps d'état")}
              enteteCible={tr("Corps d'état")}
              lignes={corpsEtat.donnees ?? []}
              chargement={corpsEtat.statut === 'chargement'}
              messageVide={tr("Aucun corps d'état n'a d'étape planifiée.")}
            />
          )}
          {groupement === 'logement' && (
            <TableauAgregats
              intitule={tr('Avancement par logement')}
              enteteCible={tr('Logement')}
              lignes={logementsEtat.donnees ?? []}
              chargement={logementsEtat.statut === 'chargement'}
              messageVide={tr('Aucun logement déclaré sur ce chantier.')}
            />
          )}
        </Tabs>
      </Card>

      {capacites.peutVoirAlertes && (
        <Card
          titre={tr('Retards et blocages')}
          description={tr(
            'Une étape dont la date prévue est dépassée sans être terminée est en retard ; un blocage immobilise une équipe et passe en premier.',
          )}
          icone={Warning}
          sansRemplissage
        >
          {alertesEtat.statut === 'erreur' ? (
            <div className="p-5">
              <EtatErreur
                message={alertesEtat.erreur}
                onReessayer={alertesEtat.recharger}
                compact
              />
            </div>
          ) : (
            <TableauAlertes lignes={alertes} chargement={alertesEtat.statut === 'chargement'} />
          )}
        </Card>
      )}

      {capacites.peutVoirStock && (
        <div className="grid gap-4 lg:grid-cols-3">
          <KpiCard
            libelle={tr('Articles suivis')}
            valeur={stock?.nombreArticles ?? '—'}
            icone={Package}
            accent="marine"
            chargement={stockEtat.statut === 'chargement'}
            lien={versStock ? lienStock() : undefined}
            libelleLien={tr('Tous les articles')}
          />
          <KpiCard
            libelle={tr('Sous le seuil critique')}
            valeur={stock?.nombreCritique ?? '—'}
            icone={Warning}
            accent="danger"
            chargement={stockEtat.statut === 'chargement'}
            lien={versStock ? lienStock('sous-critique') : undefined}
            libelleLien={tr('Articles concernés')}
          />
          <KpiCard
            libelle={tr('Stocks négatifs à corriger')}
            valeur={stock?.nombreNegatif ?? '—'}
            icone={WarningOctagon}
            accent="danger"
            chargement={stockEtat.statut === 'chargement'}
            lien={versStock ? lienStock('negatifs') : undefined}
            libelleLien={tr('Articles concernés')}
          />
        </div>
      )}

      {capacites.peutVoirStock && (
        <Card
          titre={tr('Derniers mouvements de stock')}
          description={tr('Huit dernières écritures du magasin, tous articles confondus.')}
          icone={Package}
          sansRemplissage
          pied={
            <p className="text-xs text-texte-secondaire">
              La dernière synchronisation par appareil, demandée par la même exigence, nécessite le
              référentiel des appareils ; il n'est pas encore implémenté et sera traité avec la
              supervision des appareils.
            </p>
          }
        >
          {mouvementsEtat.statut === 'erreur' ? (
            <div className="p-5">
              <EtatErreur
                message={mouvementsEtat.erreur}
                onReessayer={mouvementsEtat.recharger}
                compact
              />
            </div>
          ) : (
            <TableauMouvements
              lignes={mouvementsEtat.donnees ?? []}
              chargement={mouvementsEtat.statut === 'chargement'}
            />
          )}
        </Card>
      )}

      {/* EF-DSH-06 : direction et responsable technique (droit servi par l'API). */}
      {peut('api.rapport-hebdomadaire.lire') && <CarteRapportHebdomadaire />}
    </div>
  )
}

function TableauAlertes({ lignes, chargement }: { lignes: AlerteEtape[]; chargement: boolean }) {
  const colonnes: ColonneTable<AlerteEtape>[] = [
    {
      cle: 'logement',
      entete: tr('Logement'),
      triable: true,
      valeurTri: (ligne) => ligne.numeroLogement,
      rendu: (ligne) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-texte">{ligne.numeroLogement}</p>
          <p className="truncate text-xs text-texte-secondaire">{ligne.libelleZone}</p>
        </div>
      ),
    },
    {
      cle: 'etape',
      entete: tr('Étape'),
      triable: true,
      valeurTri: (ligne) => ligne.libelleEtape,
      rendu: (ligne) => (
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: ligne.couleurCorpsEtat }}
            aria-hidden
          />
          <div className="min-w-0">
            <p className="truncate text-texte">{ligne.libelleEtape}</p>
            <p className="truncate text-xs text-texte-secondaire">{ligne.libelleCorpsEtat}</p>
          </div>
        </div>
      ),
    },
    {
      cle: 'statut',
      entete: tr('Statut'),
      rendu: (ligne) => (
        <StatusPill
          libelle={LIBELLE_STATUT_ETAPE[ligne.statut]}
          ton={TON_STATUT_ETAPE[ligne.statut]}
          taille="sm"
        />
      ),
    },
    {
      cle: 'prevue',
      entete: tr('Date prévue'),
      triable: true,
      valeurTri: (ligne) => ligne.datePrevue ?? '',
      rendu: (ligne) => formatDate(ligne.datePrevue),
    },
    {
      cle: 'retard',
      entete: tr('Retard'),
      alignement: 'droite',
      triable: true,
      valeurTri: (ligne) => ligne.joursDeRetard,
      rendu: (ligne) =>
        ligne.joursDeRetard > 0 ? (
          <span className="font-medium text-danger">{ligne.joursDeRetard} j</span>
        ) : (
          <span className="text-texte-secondaire">—</span>
        ),
    },
    {
      cle: 'motif',
      entete: tr('Motif'),
      rendu: (ligne) => {
        if (!ligne.libelleMotifBlocage) return <span className="text-texte-secondaire">—</span>
        return (
          <div className="min-w-0">
            <p className="truncate text-texte">{ligne.libelleMotifBlocage}</p>
            {ligne.commentaire && (
              <p className="truncate text-xs text-texte-secondaire">{ligne.commentaire}</p>
            )}
          </div>
        )
      },
    },
  ]

  return (
    <Table
      intitule={tr('Étapes en retard ou bloquées')}
      colonnes={colonnes}
      lignes={lignes}
      cleLigne={(ligne) => ligne.idEtape}
      chargement={chargement}
      messageVide={tr('Aucun retard ni blocage à signaler.')}
      lectureSeule
      parPage={8}
    />
  )
}

function TableauMouvements({
  lignes,
  chargement,
}: {
  lignes: MouvementRecent[]
  chargement: boolean
}) {
  const colonnes: ColonneTable<MouvementRecent>[] = [
    {
      cle: 'article',
      entete: tr('Article'),
      triable: true,
      valeurTri: (ligne) => ligne.libelleArticle,
      rendu: (ligne) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-texte">{ligne.libelleArticle}</p>
          <p className="truncate text-xs text-texte-secondaire">{ligne.codeArticle}</p>
        </div>
      ),
    },
    {
      cle: 'sens',
      entete: tr('Sens'),
      rendu: (ligne) => (
        <StatusPill
          libelle={libelleSens(ligne.sens)}
          ton={ligne.sens > 0 ? 'succes' : 'information'}
          taille="sm"
        />
      ),
    },
    {
      cle: 'quantite',
      entete: tr('Quantité'),
      alignement: 'droite',
      triable: true,
      valeurTri: (ligne) => ligne.quantiteSaisie,
      rendu: (ligne) => formatQuantite(ligne.quantiteSaisie, ligne.codeUnite),
    },
    {
      cle: 'niveau',
      entete: tr('Niveau de l’article'),
      rendu: (ligne) => (
        <StatusPill
          libelle={LIBELLE_NIVEAU_STOCK[ligne.niveauAlerteArticle]}
          ton={TON_NIVEAU_STOCK[ligne.niveauAlerteArticle]}
          taille="sm"
        />
      ),
    },
    {
      cle: 'date',
      entete: tr('Opération'),
      triable: true,
      valeurTri: (ligne) => ligne.dateOperation,
      rendu: (ligne) => formatDate(ligne.dateOperation),
    },
    {
      cle: 'serveur',
      entete: tr('Reçu le'),
      rendu: (ligne) => (
        <span className="text-texte-secondaire">{formatDateHeure(ligne.horodatageServeur)}</span>
      ),
    },
    {
      cle: 'auteur',
      entete: tr('Auteur'),
      rendu: (ligne) => ligne.nomAuteur,
    },
  ]

  return (
    <Table
      intitule={tr('Derniers mouvements de stock')}
      colonnes={colonnes}
      lignes={lignes}
      cleLigne={(ligne) => ligne.uuid}
      chargement={chargement}
      messageVide={tr('Aucun mouvement enregistré.')}
      lectureSeule
    />
  )
}
