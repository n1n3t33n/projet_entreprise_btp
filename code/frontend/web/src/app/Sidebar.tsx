import { SignOut, UserCircle } from '@phosphor-icons/react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useT } from '@/app/preferences-context'
import { useRole } from '@/app/role-context'
import { useSession } from '@/app/session-context'
import { Logo } from '@/components/ui/Logo'
import { useDroits } from '@/app/droits-context'
import type { EntreeNavigation } from '@/config/navigation'
import {
  cheminSousSection,
  decouperChemin,
  sousSectionActive,
  sousSectionsDe,
} from '@/config/sous-sections'

/*
  Sous-entrées de l'écran ouvert : elles rendent visible la hiérarchie
  écran → sous-section. Un filet vertical les rattache à leur écran ; seule
  la sous-section ouverte est mise en avant. Les autres écrans restent
  repliés pour garder un menu court.
*/
function SousEntrees({ entree }: { entree: EntreeNavigation }) {
  const { pathname } = useLocation()
  const { base, segment } = decouperChemin(pathname)
  const sousSections = sousSectionsDe(entree.id)
  if (base !== entree.chemin || sousSections.length === 0) {
    return null
  }
  const active = sousSectionActive(entree.id, segment)

  return (
    <ul className="animate-cascade ml-6 mt-1 space-y-0.5 border-l border-white/20 pl-3">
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

export function Sidebar() {
  const { role } = useRole()
  const { ecransAutorises } = useDroits()
  const { session, fermerSession } = useSession()
  const entrees = ecransAutorises(role)
  const utilisateur = session?.utilisateur
  const t = useT()

  return (
    <aside className="fond-facade flex h-dvh w-64 shrink-0 flex-col text-white">
      <div className="p-5">
        <Logo variant="sur-marine" />
      </div>

      <nav aria-label={t.navigation.principale} className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-1">
          {entrees.map((entree) => {
            const Icone = entree.icone
            return (
              <li key={entree.id}>
                <NavLink
                  to={entree.chemin}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-full px-4 py-2.5 text-sm transition-colors duration-[var(--duree-bouton)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                      isActive
                        ? 'bg-white font-semibold text-encre shadow-douce'
                        : 'font-medium text-white/85 hover:bg-white/10'
                    }`
                  }
                >
                  <Icone size={20} weight="regular" aria-hidden />
                  <span>{t.navigation[entree.id]}</span>
                </NavLink>
                <SousEntrees entree={entree} />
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
              <p className="truncate text-xs text-white/50">{utilisateur.libellePerimetre}</p>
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
    </aside>
  )
}
