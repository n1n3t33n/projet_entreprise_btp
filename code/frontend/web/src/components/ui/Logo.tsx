import embleme from '@/assets/logo/italia-construction-embleme.png'
import logoComplet from '@/assets/logo/italia-construction-logo.png'
import { useT } from '@/app/preferences-context'
import { tr } from '@/i18n/tr'

type LogoProps = {
  variant?: 'sur-marine' | 'sur-clair'
  avecSousTitre?: boolean
}

/*
  Logo officiel d'Italia Construction S.A.R.L, société du groupe Schiavone
  (cadrage/logo/italia logo.jpeg, seulement recadré, fond blanc rendu
  transparent). Sur fond marine : la façade seule dans une tuile blanche, le
  nom en blanc. Sur fond clair : le logo complet, posé sur une plaque blanche
  pour rester lisible aussi en thème sombre (le nom de la société est marine).
*/
export function Logo({ variant = 'sur-clair', avecSousTitre = true }: LogoProps) {
  const t = useT()

  if (variant === 'sur-clair') {
    return (
      <div className="flex flex-col items-center gap-3">
        <span className="rounded-carte bg-white px-5 py-3 shadow-douce">
          <img
            src={logoComplet}
            alt={tr('Italia Construction S.A.R.L · Schiavone Group')}
            width={239}
            height={120}
            className="h-[120px] w-auto"
          />
        </span>
        {avecSousTitre && (
          <span className="text-sm font-medium text-texte-secondaire">{t.marque.sousTitre}</span>
        )}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-controle bg-white">
        <img src={embleme} alt="" width={32} height={17} className="w-8" />
      </span>
      <span className="leading-tight">
        <span className="block whitespace-nowrap text-[13px] font-bold text-white">
          ITALIA CONSTRUCTION
        </span>
        {avecSousTitre && <span className="block text-xs text-white/70">{t.marque.sousTitre}</span>}
      </span>
    </div>
  )
}
