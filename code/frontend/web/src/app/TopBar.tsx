import { Bell, CaretRight, List, MagnifyingGlass, MapPin, Question } from '@phosphor-icons/react'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useT } from '@/app/preferences-context'
import { Reglages } from '@/app/Reglages'
import { useRole } from '@/app/role-context'
import { ECRANS } from '@/config/navigation'
import { decouperChemin, sousSectionActive } from '@/config/sous-sections'
import { usePeut } from '@/features/auth/hooks/usePeut'
import { PanneauNotifications, useCompteurNotifications } from '@/features/notifications'
import { useTutoriel } from '@/features/tutoriel'

type TopBarProps = {
  menuOuvert: boolean
  onOuvrirMenu: () => void
}

export function TopBar({ menuOuvert, onOuvrirMenu }: TopBarProps) {
  const { role } = useRole()
  const location = useLocation()
  const t = useT()
  const { ouvrirAide } = useTutoriel()
  const peut = usePeut()
  const { base, segment } = decouperChemin(location.pathname)
  const entreeCourante = ECRANS.find((entree) => entree.chemin === base)
  const sousSection = entreeCourante ? sousSectionActive(entreeCourante.id, segment, peut) : null
  // Cloche (EF-NOT-01) : active pour un compte qui lit ses notifications.
  const peutLireNotifications = peut('api.notifications.lire')
  const { nonLues, actualiser } = useCompteurNotifications(peutLireNotifications)
  const [panneauOuvert, setPanneauOuvert] = useState(false)
  const libelleCloche =
    nonLues && nonLues > 0 ? `${t.coquille.notifications} (${nonLues})` : t.coquille.notifications

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b border-bordure bg-surface/85 px-3 backdrop-blur sm:gap-4 sm:px-6">
      <button
        type="button"
        aria-label={t.coquille.ouvrirMenu}
        aria-haspopup="dialog"
        aria-expanded={menuOuvert}
        onClick={onOuvrirMenu}
        className="shrink-0 rounded-controle p-2 text-marine transition-colors duration-[var(--duree-bouton)] hover:bg-fond focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle lg:hidden"
      >
        <List size={22} weight="regular" aria-hidden />
      </button>

      {/* Fil d'Ariane : écran › sous-section ouverte. */}
      <h1 className="flex min-w-0 items-center gap-2 text-base font-semibold text-marine sm:text-lg lg:shrink-0">
        <span className="truncate lg:shrink-0">
          {entreeCourante ? t.navigation[entreeCourante.id] : ''}
        </span>
        {sousSection && (
          <>
            <CaretRight
              size={14}
              weight="bold"
              aria-hidden
              className="hidden shrink-0 text-texte-attenue sm:block"
            />
            <span
              key={sousSection.id}
              className="animate-cascade hidden truncate font-medium text-texte-secondaire sm:inline"
            >
              {sousSection.libelle}
            </span>
          </>
        )}
      </h1>

      <div className="relative ml-2 hidden min-w-0 max-w-56 flex-1 xl:block">
        <MagnifyingGlass
          size={18}
          weight="regular"
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texte-attenue"
        />
        <input
          type="search"
          placeholder={t.coquille.rechercheCourte}
          aria-label={t.coquille.recherche}
          disabled
          title={t.coquille.recherche}
          className="w-full rounded-full border border-bordure bg-fond py-2 pl-10 pr-3 text-sm text-texte placeholder:text-texte-attenue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <div data-visite="affichage" className="hidden sm:block">
          <Reglages />
        </div>

        {/* Rôle et chantier figurent aussi au pied du menu : ici seulement si la place le permet. */}
        <span className="hidden items-center gap-2 whitespace-nowrap rounded-full border border-bordure px-3 py-1.5 2xl:flex">
          <span className="text-xs text-texte-secondaire">{t.coquille.role}</span>
          <span className="text-sm font-medium text-texte">{t.roles[role]}</span>
        </span>

        {/* Le pilote porte un seul chantier (cahier des charges, hypothèse H2) :
            une étiquette fixe plutôt qu'un menu qui ne proposerait rien. */}
        <span className="hidden items-center gap-2 whitespace-nowrap rounded-full border border-bordure px-3 py-2 text-sm font-medium text-texte xl:flex">
          <MapPin size={18} weight="regular" aria-hidden className="text-sarcelle" />
          <span>{t.coquille.chantierPilote}</span>
        </span>

        <button
          type="button"
          aria-label={libelleCloche}
          title={libelleCloche}
          aria-haspopup="dialog"
          disabled={!peutLireNotifications}
          onClick={() => setPanneauOuvert(true)}
          className="relative rounded-controle p-2 disabled:cursor-not-allowed disabled:opacity-50 text-texte-secondaire transition-colors duration-150 hover:bg-fond focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle"
        >
          <Bell size={20} weight="regular" aria-hidden />
          {nonLues !== null && nonLues > 0 && (
            <span
              aria-hidden
              className="absolute -right-0.5 -top-0.5 min-w-[1.125rem] rounded-full bg-danger px-1 text-center text-[0.6875rem] font-semibold leading-[1.125rem] text-white"
            >
              {nonLues > 99 ? '99+' : nonLues}
            </span>
          )}
        </button>
        {peutLireNotifications && (
          <PanneauNotifications
            ouvert={panneauOuvert}
            onFermer={() => setPanneauOuvert(false)}
            onLecture={actualiser}
          />
        )}

        <button
          type="button"
          aria-label={t.coquille.aide}
          title={t.coquille.aide}
          data-visite="aide"
          aria-haspopup="dialog"
          onClick={ouvrirAide}
          className="rounded-controle p-2 text-texte-secondaire transition-colors duration-150 hover:bg-fond focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle"
        >
          <Question size={20} weight="regular" aria-hidden />
        </button>
      </div>
    </header>
  )
}
