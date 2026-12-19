/*
  Bandeau des alertes ouvertes de l'écran Stock (EF-STK-07).

  Une pastille par nature d'alerte, de la plus grave à la moins grave ;
  chacune ouvre la liste déjà filtrée. Pendant le chargement, rien ne
  s'affiche (le bandeau complète la liste, il ne la retarde pas) ; sans
  alerte, rien non plus. Une erreur reste visible, avec « Réessayer ».
*/

import { CaretRight, Warning } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'
import { grouperAlertes } from '@/features/stock/calculs/alertes'
import { LIBELLE_TYPE_ALERTE, TON_TYPE_ALERTE } from '@/features/stock/presentation/libelles'
import type { AlerteSeuil } from '@/features/stock/types'
import { tr } from '@/i18n/tr'
import { cn } from '@/lib/cn'

export type BandeauAlertesProps = {
  alertes: AlerteSeuil[] | null
  erreur: string | null
  onReessayer: () => void
  peutValider: boolean
}

const PAR_TON = {
  danger: 'bg-danger/10 text-danger',
  alerte: 'bg-or-clair text-or',
  information: 'bg-fond-alt text-marine',
  neutre: 'bg-fond-alt text-texte-secondaire',
  succes: 'bg-succes/10 text-succes',
} as const

const CLASSES_PASTILLE =
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold'

export function BandeauAlertes({ alertes, erreur, onReessayer, peutValider }: BandeauAlertesProps) {
  if (erreur) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-carte border border-bordure bg-surface px-4 py-3 text-sm text-texte-secondaire">
        <Warning size={18} weight="bold" aria-hidden className="text-or" />
        {tr('Les alertes de stock sont indisponibles pour le moment.')}
        <Button variante="discret" taille="sm" onClick={onReessayer}>
          {tr('Réessayer')}
        </Button>
      </div>
    )
  }
  const groupes = grouperAlertes(alertes ?? [], peutValider)
  if (groupes.length === 0) {
    return null
  }
  const total = groupes.reduce((somme, groupe) => somme + groupe.nombre, 0)

  return (
    <section
      aria-label={tr('Alertes de stock')}
      className="animate-apparition flex flex-wrap items-center gap-x-4 gap-y-2 rounded-carte border border-bordure bg-surface px-4 py-3 shadow-douce"
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-marine">
        <Warning size={18} weight="bold" aria-hidden className="text-or" />
        {tr('{0} alerte(s) ouverte(s)', { 0: total })}
      </p>
      <ul className="flex flex-wrap gap-2">
        {groupes.map((groupe) => {
          const contenu = (
            <>
              <span className="tabular-nums">{groupe.nombre}</span>
              {LIBELLE_TYPE_ALERTE[groupe.type]}
            </>
          )
          const ton = PAR_TON[TON_TYPE_ALERTE[groupe.type]]
          return (
            <li key={groupe.type}>
              {groupe.lien ? (
                <Link
                  to={groupe.lien}
                  className={cn(
                    CLASSES_PASTILLE,
                    ton,
                    'transition-shadow duration-[var(--duree-bouton)] hover:shadow-douce focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle',
                  )}
                >
                  {contenu}
                  <CaretRight size={12} weight="bold" aria-hidden />
                </Link>
              ) : (
                <span className={cn(CLASSES_PASTILLE, ton)}>{contenu}</span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
