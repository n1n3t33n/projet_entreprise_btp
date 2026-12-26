import { CaretDown, SignOut, UserCircle, X } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useT } from '@/app/preferences-context'
import { useRole } from '@/app/role-context'
import { useSession } from '@/app/session-context'
import { Reglages } from '@/app/Reglages'
import { Logo } from '@/components/ui/Logo'
import { DUREE_SORTIE_MS } from '@/components/ui/motion'
import { useFocusPiege, usePresence, useVerrouScroll } from '@/components/ui/useOverlay'
import { useDroits } from '@/app/droits-context'
import { useMenuDeplie } from '@/app/useMenuDeplie'
import { usePeut } from '@/features/auth/hooks/usePeut'
import type { EntreeNavigation } from '@/config/navigation'
import {
  cheminSousSection,
  decouperChemin,
  sousSectionActive,
  sousSectionsDe,
} from '@/config/sous-sections'
import { cn } from '@/lib/cn'

/*
  Sous-entrées d'un écran : elles rendent visible la hiérarchie écran →
  sous-section. Un filet vertical les rattache à leur écran ; seule la
  sous-section ouverte est mise en avant. Par défaut, seul l'écran ouvert est
  déplié ; le chevron de chaque écran déplie ou replie ses sous-sections
  (choix conservé, voir config/menu-deplie.ts).
*/
type SousEntreesProps = {
  entree: EntreeNavigation
  /** Identifiant de la liste, relié au bouton qui la déplie (aria-controls). */
  id: string
}

function SousEntrees({ entree, id }: SousEntreesProps) {
  const { pathname } = useLocation()
  const { base, segment } = decouperChemin(pathname)
  const peut = usePeut()
  const sousSections = sousSectionsDe(entree.id, peut)
  // Sur un autre écran, aucune sous-section n'est « la page courante ».
  const active = base === entree.chemin ? sousSectionActive(entree.id, segment, peut) : null

  return (
    <ul id={id} className="animate-cascade ml-6 mt-1 space-y-0.5 border-l border-white/20 pl-3">
      {sousSections.map((sousSection) => {
        const estActive = sousSection.id === active?.id
        return (
          <li key={sousSection.id} className="relative">
            {/* Repère de la sous-section ouverte, posé sur le filet. */}
            {estActive && (
              <span
                aria-hidden
                className="absolute -left-[15px] top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-ciel"
              />
            )}
            <Link
              to={cheminSousSection(entree.id, sousSection.id)}
              aria-current={estActive ? 'page' : undefined}
              className={`block truncate rounded-full px-3 py-1.5 text-[0.8125rem] transition-colors duration-[var(--duree-bouton)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                estActive
                  ? 'bg-white/15 font-semibold text-white'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              {sousSection.libelle}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Contenu du menu, commun à la colonne fixe et au panneau des petits écrans. */
function ContenuMenu() {
  const { role } = useRole()
  const { ecransAutorises } = useDroits()
  const { session, fermerSession } = useSession()
  const { pathname } = useLocation()
  const { base } = decouperChemin(pathname)
  const menu = useMenuDeplie()
  const peut = usePeut()
  const entrees = ecransAutorises()
  const utilisateur = session?.utilisateur
  const t = useT()

  return (
    <>
      <div className="p-5">
        <Logo variant="sur-marine" />
      </div>

      <nav
        data-visite="menu"
        aria-label={t.navigation.principale}
        className="flex-1 overflow-y-auto px-3 py-2"
      >
        <ul className="space-y-1">
          {entrees.map((entree) => {
            const Icone = entree.icone
            const ouvert = base === entree.chemin
            const pliable = sousSectionsDe(entree.id, peut).length > 0
            const deplie = pliable && menu.deplie(entree.id, ouvert)
            const idListe = `sous-sections-${entree.id}`
            return (
              <li key={entree.id}>
                <div className="flex items-center gap-1">
                  <NavLink
                    to={entree.chemin}
                    className={({ isActive }) =>
                      `flex min-w-0 flex-1 items-center gap-3 rounded-full px-4 py-2.5 text-sm transition-colors duration-[var(--duree-bouton)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                        isActive
                          ? 'bg-white font-semibold text-encre shadow-douce'
                          : 'font-medium text-white/85 hover:bg-white/10'
                      }`
                    }
                  >
                    <Icone size={20} weight="regular" aria-hidden />
                    <span className="truncate">{t.navigation[entree.id]}</span>
                  </NavLink>
                  {pliable && (
                    <button
                      type="button"
                      aria-expanded={deplie}
                      aria-controls={deplie ? idListe : undefined}
                      aria-label={`${deplie ? t.coquille.replier : t.coquille.deplier} : ${t.navigation[entree.id]}`}
                      onClick={() => menu.basculerEcran(entree.id, ouvert)}
                      className="shrink-0 rounded-full p-2 text-white/70 transition-colors duration-[var(--duree-bouton)] hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                    >
                      <CaretDown
                        size={14}
                        weight="bold"
                        aria-hidden
                        className={cn(
                          'transition-transform duration-[var(--duree-bouton)] ease-[var(--courbe-entree)]',
                          deplie ? 'rotate-0' : '-rotate-90',
                        )}
                      />
                    </button>
                  )}
                </div>
                {deplie && <SousEntrees entree={entree} id={idListe} />}
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <UserCircle size={32} weight="regular" aria-hidden className="text-white/85" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : t.coquille.utilisateur}
            </p>
            <p className="truncate text-xs text-white/70">{t.roles[role]}</p>
            {utilisateur && (
              <p className="truncate text-xs text-white/50">{utilisateur.libellePerimetre ?? ''}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={fermerSession}
          className="mt-3 flex w-full items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-white/85 transition-colors duration-150 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <SignOut size={18} weight="regular" aria-hidden />
          {t.coquille.deconnexion}
        </button>
      </div>
    </>
  )
}

/** Colonne fixe, à partir de 1024 px de large. */
export function Sidebar() {
  return (
    <aside className="fond-facade hidden h-dvh w-64 shrink-0 flex-col text-white lg:flex">
      <ContenuMenu />
    </aside>
  )
}

type PanneauMenuProps = {
  ouvert: boolean
  onFermer: () => void
}

/**
 * Menu des petits écrans : il glisse par-dessus la page au lieu de lui prendre
 * 256 px. Il se referme seul dès qu'un écran est choisi.
 */
export function PanneauMenu({ ouvert, onFermer }: PanneauMenuProps) {
  const reference = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  const t = useT()
  const { present, phase } = usePresence(ouvert, DUREE_SORTIE_MS)
  useVerrouScroll(present)
  useFocusPiege(reference, present && ouvert, onFermer)

  useEffect(() => {
    onFermer()
  }, [pathname, onFermer])

  if (!present) {
    return null
  }

  const entre = phase === 'entree'
  return createPortal(
    <div className="fixed inset-0 z-40 lg:hidden">
      <div
        aria-hidden
        onClick={onFermer}
        className={cn(
          'absolute inset-0 bg-encre/40',
          entre ? 'animate-voile-entree' : 'animate-voile-sortie',
        )}
      />
      <div
        ref={reference}
        role="dialog"
        aria-modal="true"
        aria-label={t.navigation.principale}
        tabIndex={-1}
        className={cn(
          'fond-facade relative flex h-full w-72 max-w-[85vw] flex-col text-white shadow-levee',
          entre ? 'animate-menu-entree' : 'animate-menu-sortie',
        )}
      >
        <button
          type="button"
          aria-label={t.coquille.fermerMenu}
          onClick={onFermer}
          className="absolute right-3 top-3 z-10 rounded-full p-2 text-white/85 transition-colors duration-[var(--duree-bouton)] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <X size={20} weight="regular" aria-hidden />
        </button>
        <ContenuMenu />
        {/* Sous 640 px, la barre supérieure n'a pas la place de ces choix. */}
        <div className="border-t border-white/10 p-4 sm:hidden">
          <Reglages surMarine />
        </div>
      </div>
    </div>,
    document.body,
  )
}
