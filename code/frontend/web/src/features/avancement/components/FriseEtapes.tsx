/*
  Frise des étapes d'un logement : un segment par étape, dans l'ordre de la
  gamme, coloré selon son état (cycle ET-1).

  L'étape où le logement s'est arrêté (la première non validée) « respire »
  doucement : c'est là que le regard doit aller. Chaque segment porte son
  libellé et son état en texte (infobulle et lecteur d'écran), la couleur n'est
  jamais seule à porter le sens ; une légende accompagne la frise.

  Partagée par le tableau de bord (logements à suivre) et l'espace acquéreur.
  Le calcul de l'étape courante vit dans `pilotage/calculs/priorites`.
*/

import { COULEURS_GRAPHE } from '@/components/graphiques'
import { LIBELLE_STATUT_ETAPE } from '@/features/avancement/presentation/libelles'
import type { StatutEtape } from '@/features/avancement/types/enums'
import { cn } from '@/lib/cn'
import { tr } from '@/i18n/tr'

/** Couleur d'une étape selon son état. */
const COULEUR_STATUT_ETAPE: Record<StatutEtape, string> = {
  a_faire: COULEURS_GRAPHE.grille,
  en_cours: COULEURS_GRAPHE.serie1,
  terminee_declaree: COULEURS_GRAPHE.attention,
  validee: COULEURS_GRAPHE.bon,
  bloquee: COULEURS_GRAPHE.critique,
}

/** Ordre de la légende : celui du cycle ET-1. */
const ORDRE_LEGENDE: StatutEtape[] = [
  'a_faire',
  'en_cours',
  'terminee_declaree',
  'validee',
  'bloquee',
]

export type EtapeFrise = {
  id: string
  libelle: string
  statut: StatutEtape
}

type FriseEtapesProps = {
  etapes: EtapeFrise[]
  intitule: string
  /** Rang de l'étape à mettre en évidence ; `-1` pour aucune. */
  rangCourant: number
  /** Libellés propres au public (l'acquéreur lit « annoncée » plutôt que « déclarée »). */
  libelles?: Record<StatutEtape, string>
  hauteur?: 'fine' | 'large'
}

export function FriseEtapes({
  etapes,
  intitule,
  rangCourant,
  libelles = LIBELLE_STATUT_ETAPE,
  hauteur = 'fine',
}: FriseEtapesProps) {
  return (
    <ol className="flex gap-0.5" aria-label={intitule}>
      {etapes.map((etape, rang) => (
        <li
          key={etape.id}
          title={`${etape.libelle} — ${libelles[etape.statut]}`}
          className={cn(
            'relative min-w-1.5 flex-1 rounded-full',
            hauteur === 'fine' ? 'h-2.5' : 'h-3.5',
            rang === rangCourant && 'segment-respire',
          )}
          style={{
            backgroundColor: COULEUR_STATUT_ETAPE[etape.statut],
            color: COULEUR_STATUT_ETAPE[etape.statut],
          }}
          aria-current={rang === rangCourant ? 'step' : undefined}
        >
          <span className="sr-only">
            {etape.libelle} : {libelles[etape.statut]}
          </span>
        </li>
      ))}
    </ol>
  )
}

export function LegendeFrise({
  libelles = LIBELLE_STATUT_ETAPE,
}: {
  libelles?: Record<StatutEtape, string>
}) {
  return (
    <ul
      className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-texte-secondaire"
      aria-label={tr('Légende des états')}
    >
      {ORDRE_LEGENDE.map((statut) => (
        <li key={statut} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-2 w-3 rounded-full"
            style={{ backgroundColor: COULEUR_STATUT_ETAPE[statut] }}
          />
          {libelles[statut]}
        </li>
      ))}
    </ul>
  )
}
