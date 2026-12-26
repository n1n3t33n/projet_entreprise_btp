/*
  Écran /avancement du poste de pilotage : point d'entrée du module.

  Orchestre les trois écrans de ltr('étape : le suivi de l')avancement par logement,
  le détail et la validation d'une étape (en tiroir), et la déclaration de
  blocage (en ligne dans le détail). Porte l'état partagé — données chargées,
  filtre, onglet, logement ouvert — et applique le filtrage par rôle.
*/

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Buildings, ClipboardText, Clock, Path, Prohibit } from '@phosphor-icons/react'
import {
  Card,
  EtatErreur,
  IndicateurEnLigne,
  IndicateurAttente,
  KpiCard,
  Tabs,
} from '@/components/ui'
import { EnTetePage } from '@/components/templates'
import {
  listerEtapesAValider,
  listerLogements,
  listerMotifsBlocage,
  listerZones,
  obtenirSynthese,
} from '@/features/avancement/api'
import { BarreAvancement } from '@/features/avancement/components/BarreAvancement'
import { useCapacitesAvancement } from '@/features/avancement/hooks/useCapacitesAvancement'
import { useRequete } from '@/lib/hooks/useRequete'
import { repartitionEtapes, sommeComptesEtapes } from '@/features/pilotage/calculs/repartitions'
import { FluxEtapes } from '@/features/pilotage/components/FluxEtapes'
import { LIENS_PARCOURS_ETAPES } from '@/features/pilotage/presentation/graphiques'
import { EtapesAValider } from '@/features/avancement/pages/EtapesAValider'
import {
  FicheLogementTiroir,
  type CibleLogement,
} from '@/features/avancement/pages/FicheLogementTiroir'
import { SuiviLogements } from '@/features/avancement/pages/SuiviLogements'
import type { FiltreAvancement } from '@/features/avancement/types'
import {
  lienAvancement,
  lireEtatLogements,
  parametresLogements,
} from '@/features/avancement/calculs/selection'
import { useSousSection } from '@/lib/hooks/useSousSection'
import { tr } from '@/i18n/tr'

type FiltreLocal = Omit<FiltreAvancement, 'logements'>
const FILTRE_INITIAL: FiltreLocal = { recherche: '', idZone: 'toutes' }

export function PageAvancement() {
  const capacites = useCapacitesAvancement()

  // Sous-section (chemin) et état des logements (paramètre) vivent dans
  // l'adresse : un indicateur cliquable y mène directement, et « Précédent »
  // revient à la vue d'avant.
  const sousSection = useSousSection('avancement')
  const [parametres, setParametres] = useSearchParams()
  const [filtreLocal, setFiltreLocal] = useState<FiltreLocal>(FILTRE_INITIAL)
  const filtre: FiltreAvancement = { ...filtreLocal, logements: lireEtatLogements(parametres) }
  const [cible, setCible] = useState<CibleLogement | null>(null)

  const syntheseEtat = useRequete(obtenirSynthese, [])
  const zonesEtat = useRequete(listerZones, [])
  const logementsEtat = useRequete(listerLogements, [])
  // La file de validation n'est demandée qu'aux comptes qui peuvent valider :
  // le serveur la refuse (403) aux autres.
  const aValiderEtat = useRequete(
    () => (capacites.peutValider ? listerEtapesAValider() : Promise.resolve([])),
    [capacites.peutValider],
  )
  const motifsEtat = useRequete(listerMotifsBlocage, [])

  const synthese = syntheseEtat.donnees
  const logements = logementsEtat.donnees ?? []
  const zones = zonesEtat.donnees ?? []
  const aValider = aValiderEtat.donnees ?? []
  const motifs = motifsEtat.donnees ?? []

  function changerFiltre({ logements, ...local }: FiltreAvancement) {
    setFiltreLocal(local)
    if (logements !== filtre.logements) {
      setParametres(parametresLogements(logements))
    }
  }

  function rafraichir() {
    syntheseEtat.recharger()
    logementsEtat.recharger()
    aValiderEtat.recharger()
  }

  if (!capacites.peutConsulter) {
    return (
      <Card titre={tr('Accès non autorisé')}>
        <p className="text-sm text-texte-secondaire">
          {tr("Ce rôle n'a pas accès au suivi de l'avancement.")}
        </p>
      </Card>
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <EnTetePage
        titre={tr('Avancement des travaux')}
        description={tr('Chantier de Grand-Bassam — poste de pilotage')}
        niveauTitre={1}
      />

      <Card repere="avancement-global" titre={tr('Avancement du chantier')}>
        {/* Pas de barre à 0 % pendant le chargement : la valeur n'est pas encore connue. */}
        {synthese ? (
          <BarreAvancement
            pourcentageDeclare={synthese.pourcentageDeclare}
            pourcentageValide={synthese.pourcentageValide}
          />
        ) : syntheseEtat.statut === 'erreur' ? (
          <EtatErreur message={syntheseEtat.erreur} onReessayer={syntheseEtat.recharger} compact />
        ) : (
          <IndicateurEnLigne hauteur="h-6" />
        )}
      </Card>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard
          libelle={tr('Logements')}
          valeur={synthese?.nombreLogements ?? '—'}
          icone={Buildings}
          accent="marine"
          lien={lienAvancement()}
          libelleLien={tr('Tous les logements')}
        />
        <KpiCard
          libelle={tr('À valider')}
          valeur={synthese?.nombreEtapesAValider ?? '—'}
          icone={ClipboardText}
          accent="or"
          lien={capacites.peutValider ? lienAvancement({ vue: 'a-valider' }) : undefined}
          libelleLien={capacites.peutValider ? tr('Ouvrir la file de validation') : undefined}
        />
        <KpiCard
          libelle={tr('Étapes bloquées')}
          valeur={synthese?.nombreEtapesBloquees ?? '—'}
          icone={Prohibit}
          accent="danger"
          lien={lienAvancement({ logements: 'bloques' })}
          libelleLien={tr('Logements concernés')}
        />
        <KpiCard
          libelle={tr('Étapes en retard')}
          valeur={synthese?.nombreEtapesEnRetard ?? '—'}
          icone={Clock}
          accent="or"
          lien={lienAvancement({ logements: 'en-retard' })}
          libelleLien={tr('Logements concernés')}
        />
      </div>

      <Card
        titre={tr('Parcours des étapes')}
        description={tr(
          'Où en sont les étapes du chantier dans leur cycle : de la réalisation au contrôle, jusqu’à la validation.',
        )}
        icone={Path}
      >
        {synthese && logementsEtat.donnees ? (
          <FluxEtapes
            parts={repartitionEtapes(
              sommeComptesEtapes(logementsEtat.donnees),
              synthese.nombreEtapesAValider,
            )}
            liens={LIENS_PARCOURS_ETAPES}
          />
        ) : (
          <IndicateurAttente
            actif={syntheseEtat.statut !== 'erreur' && logementsEtat.statut !== 'erreur'}
            compact
          />
        )}
      </Card>

      <Tabs
        repere="vues-avancement"
        intitule={tr("Vues de l'avancement")}
        actif={sousSection.actif}
        onChanger={sousSection.changer}
        onglets={sousSection.onglets.map((onglet) =>
          onglet.id === 'a-valider' && aValider.length > 0
            ? { ...onglet, badge: aValider.length }
            : onglet,
        )}
      >
        {sousSection.actif === 'suivi' ? (
          logementsEtat.statut === 'erreur' ? (
            <Card>
              <EtatErreur
                message={logementsEtat.erreur}
                onReessayer={logementsEtat.recharger}
                compact
              />
            </Card>
          ) : (
            <SuiviLogements
              lignes={logements}
              chargement={logementsEtat.statut === 'chargement'}
              zones={zones}
              filtre={filtre}
              onFiltre={changerFiltre}
              onVoirLogement={(ligne) =>
                setCible({
                  idLogement: ligne.idLogement,
                  numero: ligne.numero,
                  idEtapeInitiale: null,
                })
              }
            />
          )
        ) : (
          <EtapesAValider
            etapes={aValider}
            chargement={aValiderEtat.statut === 'chargement'}
            onExaminer={(etape) =>
              setCible({
                idLogement: etape.idLogement,
                numero: etape.numeroLogement,
                idEtapeInitiale: etape.idEtape,
              })
            }
          />
        )}
      </Tabs>

      <FicheLogementTiroir
        cible={cible}
        capacites={capacites}
        motifs={motifs}
        onFermer={() => setCible(null)}
        onChangement={rafraichir}
      />
    </div>
  )
}
