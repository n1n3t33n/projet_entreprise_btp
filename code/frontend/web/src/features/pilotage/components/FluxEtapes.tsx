/*
  Flux des étapes du chantier, d'après le cycle ET-1 de la modélisation :
  à faire / en cours → terminée déclarée (à contrôler) → validée, avec la
  dérivation « bloquée » qui sort du flux tant que le blocage n'est pas levé.

  Chaque palier donne son nombre d'étapes et sa part du total ; il mène à
  l'écran d'avancement. Les paliers qui attendent une action humaine (contrôle,
  déblocage) « respirent » pour attirer l'œil, et un point glisse le long des
  liaisons pour donner le sens du parcours.
*/

import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle, Hourglass, Prohibit, SealCheck } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import type { GroupeEtapes, Part } from '@/features/pilotage/calculs/repartitions'
import { totalParts } from '@/features/pilotage/calculs/repartitions'
import { APPARENCE_GROUPE_ETAPES } from '@/features/pilotage/presentation/graphiques'
import { cn } from '@/lib/cn'
import { tr } from '@/i18n/tr'

const ICONE_GROUPE: Record<GroupeEtapes, Icon> = {
  restantes: Hourglass,
  aControler: SealCheck,
  validees: CheckCircle,
  bloquees: Prohibit,
}

/** Paliers qui demandent une intervention : ils sont mis en évidence s'ils ne sont pas vides. */
const DEMANDE_ACTION: ReadonlySet<GroupeEtapes> = new Set(['aControler', 'bloquees'])

/** Ordre du parcours principal (ET-1) ; « bloquées » est une dérivation. */
const PARCOURS: GroupeEtapes[] = ['restantes', 'aControler', 'validees']

const CLASSES_PALIER =
  'flex min-w-0 flex-1 flex-col gap-2 rounded-controle border border-bordure bg-surface p-3'
const CLASSES_PALIER_LIEN =
  'transition-[box-shadow,transform] duration-[var(--duree-survol)] ease-[var(--courbe-entree)] hover:-translate-y-0.5 hover:shadow-levee focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaire'

type FluxEtapesProps = {
  parts: Part<GroupeEtapes>[]
  /**
   * Vue détaillée (déjà filtrée) ouverte au clic sur chaque palier ; un palier
   * sans lien reste une simple case.
   */
  liens?: Partial<Record<GroupeEtapes, string>>
}

type PalierProps = {
  groupe: GroupeEtapes
  valeur: number
  total: number
  lien?: string
}

function Palier({ groupe, valeur, total, lien }: PalierProps) {
  const apparence = APPARENCE_GROUPE_ETAPES[groupe]
  const IconeGroupe = ICONE_GROUPE[groupe]
  const part = total > 0 ? Math.round((valeur / total) * 100) : 0
  const attire = DEMANDE_ACTION.has(groupe) && valeur > 0

  const contenu = (
    <>
      <span className="flex items-center gap-2">
        <span
          className={cn('relative size-7 shrink-0 rounded-full', attire && 'etat-respire')}
          style={{ color: apparence.couleur }}
        >
          <span
            className="relative grid size-7 place-items-center rounded-full bg-surface"
            style={{
              backgroundColor: `color-mix(in srgb, ${apparence.couleur} 18%, var(--color-surface))`,
            }}
          >
            <IconeGroupe size={16} weight="bold" aria-hidden="true" />
          </span>
        </span>
        <span className="text-xs leading-tight font-medium text-texte-secondaire">
          {apparence.libelle}
        </span>
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="text-2xl font-bold leading-none text-marine tabular-nums">{valeur}</span>
        <span className="text-xs text-texte-secondaire">{part} %</span>
      </span>
      <span className="h-1.5 overflow-hidden rounded-full bg-fond-alt" aria-hidden="true">
        <span
          className="block h-full rounded-full"
          style={{ width: `${part}%`, backgroundColor: apparence.couleur }}
        />
      </span>
    </>
  )

  if (!lien) {
    return <div className={CLASSES_PALIER}>{contenu}</div>
  }
  return (
    <Link to={lien} className={cn(CLASSES_PALIER, CLASSES_PALIER_LIEN)}>
      {contenu}
    </Link>
  )
}

function Liaison() {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center gap-0.5 text-texte-attenue max-md:rotate-90"
    >
      <span className="flux-liaison block h-0.5 w-6 rounded-full bg-bordure" />
      <ArrowRight size={14} weight="bold" />
    </span>
  )
}

export function FluxEtapes({ parts, liens }: FluxEtapesProps) {
  const total = totalParts(parts)
  const valeurDe = (groupe: GroupeEtapes) => parts.find((part) => part.cle === groupe)?.valeur
  const parcours = PARCOURS.filter((groupe) => valeurDe(groupe) !== undefined)
  const bloquees = valeurDe('bloquees') ?? 0

  return (
    <div className="flex flex-col gap-3">
      <ol
        className="flex flex-col items-stretch gap-2 md:flex-row md:items-center"
        aria-label={tr('Parcours des étapes')}
      >
        {parcours.map((groupe, rang) => (
          <li key={groupe} className="contents">
            {rang > 0 && <Liaison />}
            <Palier
              groupe={groupe}
              valeur={valeurDe(groupe) ?? 0}
              total={total}
              lien={liens?.[groupe]}
            />
          </li>
        ))}
      </ol>

      <div className="flex items-stretch gap-2 md:w-1/3">
        <span
          aria-hidden="true"
          className="ml-6 w-4 shrink-0 rounded-bl-controle border-b-2 border-l-2 border-dashed border-bordure"
        />
        <Palier groupe="bloquees" valeur={bloquees} total={total} lien={liens?.bloquees} />
      </div>

      <p className="text-xs text-texte-secondaire">
        {tr(
          'Une étape avance de gauche à droite ; une étape bloquée sort du parcours jusqu’à la levée du blocage.',
        )}
      </p>
    </div>
  )
}
