import { Compass } from '@phosphor-icons/react'
import { useId } from 'react'
import { Link } from 'react-router-dom'
import { Button, Drawer } from '@/components/ui'
import { compterMissions } from '@/features/tutoriel/calculs/progression'
import { cheminEmplacement } from '@/features/tutoriel/presentation/chemins'
import type { Mission, Progression } from '@/features/tutoriel/types/domaine'
import { tr } from '@/i18n/tr'
import { cn } from '@/lib/cn'

type PanneauAideProps = {
  ouvert: boolean
  onFermer: () => void
  missions: readonly Mission[]
  progression: Progression
  onBasculer: (idMission: string) => void
  onRevoirVisite: () => void
}

/** Aide : revoir la visite, et cocher ses premières missions. */
export function PanneauAide({
  ouvert,
  onFermer,
  missions,
  progression,
  onBasculer,
  onRevoirVisite,
}: PanneauAideProps) {
  const { faites, total } = compterMissions(progression, missions)

  return (
    <Drawer
      ouvert={ouvert}
      onFermer={onFermer}
      titre={tr('Aide et prise en main')}
      description={tr('Découvrez vos écrans à votre rythme.')}
    >
      <div className="flex flex-col gap-6">
        <Button variante="secondaire" icone={Compass} onClick={onRevoirVisite}>
          {tr('Revoir la visite guidée')}
        </Button>

        {total > 0 && (
          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-base font-bold text-marine">{tr('Vos premières missions')}</h3>
              <p className="text-sm text-texte-secondaire">
                {tr('{faites} sur {total}', { faites, total })}
              </p>
            </div>
            <p className="text-sm text-texte-secondaire">
              {faites === total
                ? tr('Tout est fait : vous connaissez l’essentiel.')
                : tr('Cochez chaque mission une fois réalisée. Aucune ne modifie les données.')}
            </p>
            <ul className="flex flex-col gap-2">
              {missions.map((mission) => (
                <LigneMission
                  key={mission.id}
                  mission={mission}
                  faite={progression.missions.includes(mission.id)}
                  onBasculer={() => onBasculer(mission.id)}
                  onAller={onFermer}
                />
              ))}
            </ul>
          </section>
        )}
      </div>
    </Drawer>
  )
}

type LigneMissionProps = {
  mission: Mission
  faite: boolean
  onBasculer: () => void
  onAller: () => void
}

function LigneMission({ mission, faite, onBasculer, onAller }: LigneMissionProps) {
  const id = useId()

  return (
    <li className="flex items-start gap-3 rounded-controle border border-bordure p-3">
      <input
        id={id}
        type="checkbox"
        checked={faite}
        onChange={onBasculer}
        aria-describedby={`${id}-aide`}
        className="mt-0.5 h-5 w-5 shrink-0 accent-sarcelle"
      />
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className={cn(
            'block cursor-pointer text-sm font-semibold',
            faite ? 'text-texte-secondaire line-through' : 'text-texte',
          )}
        >
          {mission.titre}
        </label>
        <p id={`${id}-aide`} className="mt-0.5 text-sm text-texte-secondaire">
          {mission.aide}
        </p>
        <Link
          to={cheminEmplacement(mission.lieu)}
          onClick={onAller}
          aria-label={tr('Y aller : {mission}', { mission: mission.titre })}
          className="mt-1.5 inline-block rounded text-sm font-semibold text-sarcelle hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle"
        >
          {tr('Y aller')}
        </Link>
      </div>
    </li>
  )
}
