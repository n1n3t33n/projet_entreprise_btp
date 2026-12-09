/*
  Scène de chantier dessinée : un bâtiment livré, un bâtiment en cours sous
  échafaudage et une grue. Purement décorative (masquée aux lecteurs d'écran),
  elle illustre les cartes d'avancement.

  Les couleurs viennent des jetons de la charte : la scène suit donc le thème
  clair ou sombre sans variante à maintenir. Pas d'animation : la carte est
  vue plusieurs fois par jour, le mouvement n'apporterait rien.
*/

import { cn } from '@/lib/cn'

/** Fenêtres du bâtiment livré : colonnes × étages. */
const FENETRES = Array.from({ length: 4 }, (_, etage) =>
  Array.from({ length: 3 }, (_, colonne) => ({ x: 28 + colonne * 16, y: 58 + etage * 15 })),
).flat()

export function IllustrationChantier({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 140"
      aria-hidden="true"
      focusable="false"
      className={cn('h-auto', className ?? 'w-full')}
    >
      {/* Soleil */}
      <circle cx="208" cy="22" r="11" fill="var(--color-sable)" opacity="0.9" />

      {/* Sol */}
      <rect x="6" y="122" width="228" height="4" rx="2" fill="var(--color-bordure)" />

      {/* Bâtiment livré */}
      <rect x="20" y="48" width="60" height="74" rx="3" fill="var(--color-encre)" />
      {FENETRES.map((fenetre) => (
        <rect
          key={`${fenetre.x}-${fenetre.y}`}
          x={fenetre.x}
          y={fenetre.y}
          width="10"
          height="8"
          rx="1.5"
          fill="var(--color-ciel)"
          opacity="0.75"
        />
      ))}

      {/* Bâtiment en cours : deux niveaux montés, un en coffrage */}
      <rect
        x="96"
        y="94"
        width="54"
        height="28"
        rx="2"
        fill="var(--color-sarcelle)"
        opacity="0.85"
      />
      <rect
        x="96"
        y="70"
        width="54"
        height="24"
        rx="2"
        fill="var(--color-sarcelle)"
        opacity="0.45"
      />
      <rect
        x="96"
        y="48"
        width="54"
        height="22"
        rx="2"
        fill="none"
        stroke="var(--color-sarcelle)"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      {/* Échafaudage */}
      <g stroke="var(--color-texte-attenue)" strokeWidth="1.2" strokeLinecap="round">
        <line x1="90" y1="44" x2="90" y2="122" />
        <line x1="156" y1="44" x2="156" y2="122" />
        <line x1="90" y1="70" x2="156" y2="70" />
        <line x1="90" y1="94" x2="156" y2="94" />
        <line x1="90" y1="70" x2="96" y2="94" />
        <line x1="150" y1="94" x2="156" y2="70" />
      </g>

      {/* Grue */}
      <g stroke="var(--color-or)" strokeWidth="3" strokeLinecap="round" fill="none">
        <line x1="186" y1="122" x2="186" y2="30" />
        <line x1="120" y1="32" x2="226" y2="32" />
        <line x1="186" y1="30" x2="206" y2="18" />
        <line x1="206" y1="18" x2="226" y2="32" />
      </g>
      <line
        x1="136"
        y1="32"
        x2="136"
        y2="52"
        stroke="var(--color-texte-attenue)"
        strokeWidth="1.2"
      />
      <rect x="128" y="52" width="16" height="8" rx="1.5" fill="var(--color-or)" />
      <rect x="214" y="34" width="12" height="10" rx="1.5" fill="var(--color-encre)" />
    </svg>
  )
}
