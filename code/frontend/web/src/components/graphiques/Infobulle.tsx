/*
  Infobulle commune à tous les graphiques Recharts.

  Le texte garde les couleurs de texte de la charte ; seule la pastille porte la
  couleur de la série, pour que la valeur reste lisible dans les deux thèmes.
*/

type EntreeInfobulle = {
  name?: string | number
  value?: string | number | readonly (string | number)[]
  color?: string
  dataKey?: string | number
  payload?: { couleur?: string }
}

type InfobulleProps = {
  active?: boolean
  label?: string | number
  payload?: readonly EntreeInfobulle[]
  /** Met en forme une valeur (unité, pourcentage). */
  formatValeur?: (valeur: number) => string
  /** Met en forme l'intitulé (une date, par exemple). */
  formatLibelle?: (libelle: string) => string
}

export function Infobulle({
  active,
  label,
  payload,
  formatValeur = (valeur) => String(valeur),
  formatLibelle = (libelle) => libelle,
}: InfobulleProps) {
  if (!active || !payload || payload.length === 0) {
    return null
  }

  return (
    <div className="rounded-controle border border-bordure bg-surface px-3 py-2 text-xs shadow-levee">
      {label !== undefined && label !== '' && (
        <p className="mb-1 font-semibold text-texte">{formatLibelle(String(label))}</p>
      )}
      <ul className="flex flex-col gap-1">
        {payload.map((entree) => (
          <li key={String(entree.dataKey ?? entree.name)} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: entree.payload?.couleur ?? entree.color }}
            />
            <span className="text-texte-secondaire">{entree.name}</span>
            <span className="ml-auto pl-3 font-semibold tabular-nums text-texte">
              {formatValeur(Number(entree.value))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
