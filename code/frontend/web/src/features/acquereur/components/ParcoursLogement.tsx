/*
  Parcours du logement, vu par l'acquéreur (EF-ACQ-01).

  Placé sous la jauge d'avancement global, qui dit déjà « combien » : la
  frise dit « où », c'est-à-dire les étapes dans l'ordre de la gamme, avec
  l'étape en cours de route mise en évidence et nommée en clair. Pas de
  graphique de plus : l'acquéreur n'est pas un professionnel du chantier, une
  seule lecture simple vaut mieux que plusieurs.

  Vocabulaire acquéreur : une étape « terminée déclarée » est dite
  « annoncée » (comme dans la jauge de la page).
*/

import { FriseEtapes, LegendeFrise } from '@/features/avancement/components/FriseEtapes'
import { LIBELLE_STATUT_ETAPE } from '@/features/avancement/presentation/libelles'
import type { StatutEtape } from '@/features/avancement/types/enums'
import type { AvancementLogement } from '@/features/acquereur/types/domaine'
import { rangEtapeCourante } from '@/features/pilotage/calculs/priorites'
import { tr } from '@/i18n/tr'

const LIBELLES_ACQUEREUR: Record<StatutEtape, string> = {
  ...LIBELLE_STATUT_ETAPE,
  terminee_declaree: tr('Annoncée'),
}

export function ParcoursLogement({ logement }: { logement: AvancementLogement }) {
  const courante = rangEtapeCourante(logement.etapes.map((etape) => etape.statut))
  const etapeCourante = courante >= 0 ? logement.etapes[courante] : undefined

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="text-sm text-texte-secondaire">
        {etapeCourante ? (
          <>
            {tr('Étape en cours de route :')}{' '}
            <span className="font-semibold text-texte">{etapeCourante.libelleEtape}</span>
            {' · '}
            {LIBELLES_ACQUEREUR[etapeCourante.statut]}
          </>
        ) : (
          tr('Toutes les étapes de votre logement sont validées.')
        )}
      </p>
      <FriseEtapes
        etapes={logement.etapes.map((etape) => ({
          id: etape.idEtape,
          libelle: etape.libelleEtape,
          statut: etape.statut,
        }))}
        rangCourant={courante}
        intitule={tr('Étapes de votre logement')}
        libelles={LIBELLES_ACQUEREUR}
        hauteur="large"
      />
      <LegendeFrise libelles={LIBELLES_ACQUEREUR} />
    </div>
  )
}
