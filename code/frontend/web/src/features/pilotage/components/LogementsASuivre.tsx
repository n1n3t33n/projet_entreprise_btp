/*
  Logements à suivre : la frise des étapes de chaque logement qui pose
  problème, pour voir où en est chaque opération sans ouvrir sa fiche.

  « Intelligent » au sens du cahier des charges : on ne montre pas tous les
  logements, seulement les plus urgents (règle dans `calculs/priorites`), et
  dans chaque frise l'étape où le logement s'est arrêté est mise en évidence.
  Chaque frise charge ses étapes séparément : une frise lente ou en échec
  n'empêche pas les autres de s'afficher.
*/

import { Link } from 'react-router-dom'
import { Prohibit, Clock } from '@phosphor-icons/react'
import { EtatErreur, IndicateurAttente, StatusPill } from '@/components/ui'
import { listerEtapesLogement } from '@/features/avancement/api'
import { rangEtapeCourante } from '@/features/pilotage/calculs/priorites'
import { FriseEtapes, LegendeFrise } from '@/features/avancement/components/FriseEtapes'
import { LIBELLE_STATUT_ETAPE } from '@/features/pilotage/presentation/libelles'
import type { AvancementAgrege } from '@/features/pilotage/types'
import { useRequete } from '@/lib/hooks/useRequete'
import { formatPourcentage } from '@/lib/format'
import { tr } from '@/i18n/tr'

function FriseLogement({ logement, lien }: { logement: AvancementAgrege; lien: string }) {
  const etapesEtat = useRequete(() => listerEtapesLogement(logement.idCible), [logement.idCible])
  const etapes = etapesEtat.donnees ?? []
  const courante = rangEtapeCourante(etapes.map((etape) => etape.statut))
  const etapeCourante = courante >= 0 ? etapes[courante] : undefined

  return (
    <li className="flex flex-col gap-2 rounded-controle border border-bordure bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          to={lien}
          className="font-semibold text-texte hover:text-primaire focus-visible:outline-2 focus-visible:outline-primaire"
        >
          {logement.libelleCible}
        </Link>
        {logement.libelleSecondaire && (
          <span className="text-xs text-texte-secondaire">{logement.libelleSecondaire}</span>
        )}
        <span className="ml-auto flex items-center gap-1.5">
          {logement.nombreBloquees > 0 && (
            <StatusPill
              libelle={tr('{0} bloquée(s)', { 0: logement.nombreBloquees })}
              ton="danger"
              taille="sm"
              icone={Prohibit}
            />
          )}
          {logement.nombreEnRetard > 0 && (
            <StatusPill
              libelle={tr('{0} en retard', { 0: logement.nombreEnRetard })}
              ton="alerte"
              taille="sm"
              icone={Clock}
            />
          )}
          <span className="text-xs font-semibold text-texte tabular-nums">
            {formatPourcentage(logement.pourcentageValide)}
          </span>
        </span>
      </div>

      {etapesEtat.statut === 'erreur' ? (
        <EtatErreur message={etapesEtat.erreur} onReessayer={etapesEtat.recharger} compact />
      ) : etapesEtat.donnees === null ? (
        <IndicateurAttente actif compact className="min-h-8 py-1" />
      ) : (
        <>
          <FriseEtapes
            etapes={etapes.map((etape) => ({
              id: etape.idEtape,
              libelle: etape.libelleEtape,
              statut: etape.statut,
            }))}
            rangCourant={courante}
            intitule={tr('Étapes du logement {0}', { 0: logement.libelleCible })}
          />
          <p className="text-xs text-texte-secondaire">
            {etapeCourante ? (
              <>
                {tr('Arrêté à')}{' '}
                <span className="font-medium text-texte">{etapeCourante.libelleEtape}</span>
                {' · '}
                {LIBELLE_STATUT_ETAPE[etapeCourante.statut]}
              </>
            ) : (
              tr('Toutes les étapes sont validées.')
            )}
          </p>
        </>
      )}
    </li>
  )
}

type LogementsASuivreProps = {
  logements: AvancementAgrege[]
  lienDetail: string
}

export function LogementsASuivre({ logements, lienDetail }: LogementsASuivreProps) {
  if (logements.length === 0) {
    return (
      <p className="rounded-controle bg-fond-alt px-3 py-4 text-center text-sm text-texte-secondaire">
        {tr('Aucun logement ne demande d’attention particulière.')}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid gap-2 lg:grid-cols-2">
        {logements.map((logement) => (
          <FriseLogement key={logement.idCible} logement={logement} lien={lienDetail} />
        ))}
      </ul>
      <LegendeFrise />
    </div>
  )
}
