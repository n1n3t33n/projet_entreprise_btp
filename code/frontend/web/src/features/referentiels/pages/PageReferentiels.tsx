/*
  Écran /referentiels du poste de pilotage : point d'entrée du module.

  Orchestre les trois référentiels du cœur structurant via des onglets :
  - le catalogue d'articles (EF-REF-03) ;
  - les magasins (EF-REF-02) ;
  - les chantiers, zones et logements (EF-REF-01).

  Il applique le filtrage par rôle via les capacités et transmet le droit
  d'édition aux écrans ; ceux-ci chargent leurs propres données. Les référentiels
  restants (gammes et corps d'état, unités et conditionnements en édition,
  paramétrage et règles) relèvent d'une étape ultérieure.
*/

import { Card, Tabs } from '@/components/ui'
import { useCapacitesReferentiels } from '@/features/referentiels/hooks/useCapacitesReferentiels'
import { CatalogueArticles } from '@/features/referentiels/pages/CatalogueArticles'
import { ChantiersZones } from '@/features/referentiels/pages/ChantiersZones'
import { MagasinsReferentiel } from '@/features/referentiels/pages/MagasinsReferentiel'
import { tr } from '@/i18n/tr'
import { useSousSection } from '@/lib/hooks/useSousSection'

export function PageReferentiels() {
  const capacites = useCapacitesReferentiels()
  const { actif: onglet, changer: setOnglet, onglets } = useSousSection('referentiels')

  if (!capacites.peutConsulter) {
    return (
      <Card titre={tr('Accès non autorisé')}>
        <p className="text-sm text-texte-secondaire">
          {tr("Ce rôle n'a pas accès aux référentiels du poste de pilotage.")}
        </p>
      </Card>
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Tabs intitule={tr('Référentiels')} actif={onglet} onChanger={setOnglet} onglets={onglets}>
        {onglet === 'catalogue' && <CatalogueArticles peutEditer={capacites.peutEditerCatalogue} />}
        {onglet === 'magasins' && <MagasinsReferentiel peutEditer={capacites.peutEditerMagasins} />}
        {onglet === 'chantiers' && <ChantiersZones peutEditer={capacites.peutEditerStructure} />}
      </Tabs>
    </div>
  )
}
