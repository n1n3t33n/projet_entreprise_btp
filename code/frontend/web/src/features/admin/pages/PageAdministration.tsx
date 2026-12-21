/*
  Écran /administration : comptes, droits, appareils, journal d'audit et import
  (charte § 9.2 ; écrans 12, 13 et 14 regroupés sous l'acteur Administrateur).

  Onglets, tous rattachés à l'administrateur fonctionnel par UC-4 :
  - Comptes utilisateurs — comptes nominatifs, rôle et périmètre (EF-AUT-01/02) ;
  - Matrice des droits — quel rôle accède à quel écran (CL-1
    `Role.accorder/retirer(permission)`) ;
  - Appareils — supervision et révocation (EF-ADM-03, EF-AUT-06) ;
  - Réglages — valeurs communes à toute l'application ;
  - Journal d'audit — actions d'administration, lecture seule (EF-AUT-08) ;
  - Import CSV — données initiales des référentiels (EF-ADM-02).

  Regrouper ces écrans sous un seul point de menu suit UC-4, qui place toutes
  ces actions sous le même acteur. Ltr('ACCÈS à l')écran reste décidé par la matrice
  des droits ; les capacités d'écriture (modifier les droits, révoquer, importer)
  sont réservées au rôle système (`capacites`).
*/

import { Card, Tabs } from '@/components/ui'
import { EnTetePage } from '@/components/templates'
import { useDroits } from '@/app/droits-context'
import { capacitesAdmin } from '@/features/admin/config/capacites'
import { usePeut } from '@/features/auth/hooks/usePeut'
import { ComptesUtilisateurs } from '@/features/admin/pages/ComptesUtilisateurs'
import { MatriceDroits } from '@/features/admin/pages/MatriceDroits'
import { SupervisionAppareils } from '@/features/admin/pages/SupervisionAppareils'
import { JournalAudit } from '@/features/admin/pages/JournalAudit'
import { ImportReferentiels } from '@/features/admin/pages/ImportReferentiels'
import { ReglagesApplication } from '@/features/admin/pages/ReglagesApplication'
import { TableauAdministration } from '@/features/admin/pages/TableauAdministration'
import { UsagePilote } from '@/features/admin/pages/UsagePilote'
import { tr } from '@/i18n/tr'
import { useSousSection } from '@/lib/hooks/useSousSection'

export function PageAdministration() {
  const { etat, erreur } = useDroits()
  const capacites = capacitesAdmin(usePeut())
  const { actif: onglet, changer: setOnglet, onglets } = useSousSection('administration')

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <EnTetePage
        titre={tr('Administration')}
        description={tr(
          "Vue d'ensemble, comptes, droits, appareils, réglages, journal d'audit, import des référentiels et usage du pilote",
        )}
        niveauTitre={2}
      />

      <Tabs intitule={tr('Administration')} actif={onglet} onChanger={setOnglet} onglets={onglets}>
        {onglet === 'apercu' && <TableauAdministration />}

        {onglet === 'comptes' && (
          <ComptesUtilisateurs peutModifier={capacites.peutModifierDroits} />
        )}

        {onglet === 'droits' && (
          <>
            {erreur && (
              <Card titre={tr('Droits indisponibles')}>
                <p className="text-sm text-danger">{erreur}</p>
              </Card>
            )}
            {etat && <MatriceDroits etat={etat} peutModifier={capacites.peutModifierDroits} />}
          </>
        )}

        {onglet === 'appareils' && (
          <SupervisionAppareils peutModifier={capacites.peutRevoquerAppareil} />
        )}

        {onglet === 'reglages' && <ReglagesApplication peutModifier={capacites.peutRegler} />}

        {onglet === 'audit' && <JournalAudit />}

        {onglet === 'import' && <ImportReferentiels peutImporter={capacites.peutImporter} />}

        {onglet === 'usage' && <UsagePilote />}
      </Tabs>
    </div>
  )
}
