/*
  Écran /equipes : équipes, membres et affectation du travail (EF-REF-06).
  Charte § 9.2, écran 15.

  Deux onglets, chacun ouvert selon les permissions de la session
  (`config/sous-sections`) :
  - Équipes et membres — composition (MPD-1 `equipe` / `membre_equipe`) ;
    l'administrateur et le chef de chantier la modifient ;
  - Affectation — confier des étapes à un membre par sa fiche de route
    (MPD-5) ; le responsable technique et le chef de chantier affectent.
    L'administrateur ne voit pas cet onglet : c'est une donnée métier
    (cahier § 5.1).
*/

import { Tabs } from '@/components/ui'
import { EnTetePage } from '@/components/templates'
import { useCapacitesEquipes } from '@/features/equipes/hooks/useCapacitesEquipes'
import { AffectationPanneau } from '@/features/equipes/pages/AffectationPanneau'
import { CompositionPanneau } from '@/features/equipes/pages/CompositionPanneau'
import { tr } from '@/i18n/tr'
import { useSousSection } from '@/lib/hooks/useSousSection'

export function PageEquipes() {
  const capacites = useCapacitesEquipes()
  const { actif: onglet, changer: setOnglet, onglets } = useSousSection('equipes')

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <EnTetePage
        titre={tr('Équipes et affectation')}
        description={tr('Composition des équipes et affectation des étapes par fiche de route')}
        niveauTitre={2}
      />

      <Tabs intitule={tr('Équipes')} actif={onglet} onChanger={setOnglet} onglets={onglets}>
        {onglet === 'membres' && <CompositionPanneau peutComposer={capacites.peutComposer} />}
        {onglet === 'affectation' && <AffectationPanneau peutAffecter={capacites.peutAffecter} />}
      </Tabs>
    </div>
  )
}
