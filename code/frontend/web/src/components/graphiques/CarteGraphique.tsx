/*
  Carte d'un graphique : titre, légende, dessin et vue tableau.

  Toutes les cartes de graphiques ont la même ossature, ce qui donne au tableau
  de bord un rythme régulier et garantit l'accessibilité :
  - la légende nomme chaque couleur (l'identité n'est jamais portée par la
    couleur seule) ;
  - « Voir les données » déplie un tableau qui dit la même chose que le dessin.
*/

import type { ReactNode } from 'react'
import type { Icon } from '@phosphor-icons/react'
import { Card } from '@/components/ui/Card'
import type { ElementLegende, TableauDonnees } from '@/components/graphiques/types'
import { cn } from '@/lib/cn'
import { tr } from '@/i18n/tr'

type CarteGraphiqueProps = {
  titre: string
  description?: string
  icone?: Icon
  /** Légende ; omise pour une série unique, que le titre nomme déjà. */
  legende?: ElementLegende[]
  tableau?: TableauDonnees
  /** Contrôles placés à droite du titre (bascule de vue, lien de détail). */
  actions?: ReactNode
  children: ReactNode
  className?: string
}

export function Legende({ elements }: { elements: ElementLegende[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-texte-secondaire">
      {elements.map((element) => (
        <li key={element.cle} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: element.couleur }}
          />
          <span>{element.libelle}</span>
          {element.valeur && <span className="font-semibold text-texte">{element.valeur}</span>}
        </li>
      ))}
    </ul>
  )
}

function VueTableau({ tableau, titre }: { tableau: TableauDonnees; titre: string }) {
  return (
    <details className="group mt-3 text-sm">
      <summary className="cursor-pointer select-none text-xs font-medium text-texte-secondaire hover:text-texte">
        {tr('Voir les données')}
      </summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">{titre}</caption>
          <thead>
            <tr className="text-texte-secondaire">
              {tableau.entetes.map((entete) => (
                <th key={entete} scope="col" className="py-1.5 pr-3 font-medium">
                  {entete}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableau.lignes.map((ligne, rang) => (
              <tr key={`${titre}-${rang}`} className="border-t border-bordure text-texte">
                {ligne.map((cellule, colonne) => (
                  <td key={`${rang}-${colonne}`} className="py-1.5 pr-3 tabular-nums">
                    {cellule}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

export function CarteGraphique({
  titre,
  description,
  icone,
  legende,
  tableau,
  actions,
  children,
  className,
}: CarteGraphiqueProps) {
  return (
    <Card
      titre={titre}
      description={description}
      icone={icone}
      actions={actions}
      niveauTitre={3}
      className={cn('min-w-0', className)}
    >
      {legende && legende.length > 1 && (
        <div className="mb-3">
          <Legende elements={legende} />
        </div>
      )}
      <figure className="m-0" aria-label={titre}>
        {children}
      </figure>
      {tableau && <VueTableau tableau={tableau} titre={titre} />}
    </Card>
  )
}
