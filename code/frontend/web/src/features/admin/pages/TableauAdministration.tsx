/*
  Tableau d'administration (arbitrage du 2026-12-20) : ce que l'écran
  « Tableau de bord » montre à l'administrateur, sa page d'accueil. Il résume les ACCÈS — comptes, téléphones, connexions,
  actions d'administration, usage de l'outil — et jamais les données métier
  (cahier § 5.1 « l'administrateur gère les accès, pas le métier »,
  matrice 5.2).

  Chaque carte n'est chargée que si la session détient la permission d'API
  correspondante ; les calculs vivent dans `calculs/tableau-administration`.
*/

import { Link } from 'react-router-dom'
import {
  ClockCounterClockwise,
  DeviceMobile,
  DeviceMobileSlash,
  SignIn,
  UsersThree,
} from '@phosphor-icons/react'
import { Card, ContenuAsynchrone, KpiCard, StatusPill } from '@/components/ui'
import { libelleRoleCompte } from '@/app/role-context'
import { listerAppareils } from '@/features/admin/api/appareils'
import { chargerAudit } from '@/features/admin/api/audit'
import {
  JOURS_CONNEXIONS,
  syntheseAppareils,
  syntheseComptes,
  syntheseConnexions,
} from '@/features/admin/calculs/tableau-administration'
import {
  LIBELLE_FRAICHEUR,
  fraicheurSynchro,
} from '@/features/admin/presentation/appareils-libelles'
import { libelleAction, tonAction } from '@/features/admin/presentation/audit-libelles'
import { usePeut } from '@/features/auth/hooks/usePeut'
import { listerComptes } from '@/features/auth/api'
// Chemins directs (et non l'index du module) : le tableau de bord du pilotage
// affiche cet écran, l'index créerait une dépendance circulaire.
import { chargerUsage, PERIODES_USAGE } from '@/features/pilotage/api/indicateurs'
import { TableauIndicateurs } from '@/features/pilotage/components/TableauIndicateurs'
import { tr } from '@/i18n/tr'
import { formatDateHeure } from '@/lib/format'
import { useRequete } from '@/lib/hooks/useRequete'

/** Lignes montrées dans les listes courtes de l'accueil. */
const LIGNES_APERCU = 5
/** Entrées lues pour compter les connexions de la semaine. */
const ENTREES_CONNEXIONS = 500

async function aucuneDonnee<T>(valeur: T): Promise<T> {
  return valeur
}

function LienVers({ vers, children }: { vers: string; children: string }) {
  return (
    <Link
      to={vers}
      className="text-sm font-medium text-sarcelle hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle"
    >
      {children}
    </Link>
  )
}

export function TableauAdministration() {
  const peut = usePeut()
  const voitComptes = peut('api.comptes.lire')
  const voitAppareils = peut('api.appareils.lire')
  const voitAudit = peut('api.audit.lire')
  const voitUsage = peut('api.usage.lire')

  const comptesEtat = useRequete(
    () => (voitComptes ? listerComptes() : aucuneDonnee([])),
    [voitComptes],
  )
  const appareilsEtat = useRequete(
    () => (voitAppareils ? listerAppareils() : aucuneDonnee([])),
    [voitAppareils],
  )
  const connexionsEtat = useRequete(
    () =>
      voitAudit
        ? Promise.all([
            chargerAudit({ action: 'connexion', idAuteur: null, limite: ENTREES_CONNEXIONS }),
            chargerAudit({ action: 'echec_connexion', idAuteur: null, limite: ENTREES_CONNEXIONS }),
          ]).then(([connexions, echecs]) => [...connexions, ...echecs])
        : aucuneDonnee([]),
    [voitAudit],
  )
  const auditEtat = useRequete(
    () =>
      voitAudit
        ? chargerAudit({ action: null, idAuteur: null, limite: LIGNES_APERCU })
        : aucuneDonnee([]),
    [voitAudit],
  )
  const usageEtat = useRequete(
    () => (voitUsage ? chargerUsage(PERIODES_USAGE[0]) : aucuneDonnee(null)),
    [voitUsage],
  )

  const maintenant = new Date()
  const comptes = syntheseComptes(comptesEtat.donnees ?? [])
  const appareils = syntheseAppareils(appareilsEtat.donnees ?? [], maintenant)
  const connexions = syntheseConnexions(connexionsEtat.donnees ?? [], maintenant)

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {voitComptes && (
          <KpiCard
            libelle={tr('Comptes actifs')}
            valeur={comptes.actifs}
            unite={tr('sur {0}', { 0: comptes.total })}
            icone={UsersThree}
            accent="marine"
            chargement={comptesEtat.statut === 'chargement'}
            lien="/administration/comptes"
            libelleLien={tr('Voir les comptes')}
          />
        )}
        {voitAppareils && (
          <KpiCard
            libelle={tr('Téléphones actifs')}
            valeur={appareils.actifs}
            unite={tr('{0} révoqué(s)', { 0: appareils.revoques })}
            icone={DeviceMobile}
            accent="sarcelle"
            chargement={appareilsEtat.statut === 'chargement'}
            lien="/administration/appareils"
            libelleLien={tr('Voir les appareils')}
          />
        )}
        {voitAppareils && (
          <KpiCard
            libelle={tr('Téléphones à relancer')}
            valeur={appareils.aRelancer.length}
            icone={DeviceMobileSlash}
            accent={appareils.aRelancer.length > 0 ? 'or' : 'succes'}
            chargement={appareilsEtat.statut === 'chargement'}
          />
        )}
        {voitAudit && (
          <KpiCard
            libelle={tr('Échecs de connexion ({0}\u00a0j)', { 0: JOURS_CONNEXIONS })}
            valeur={connexions.echecs}
            unite={tr('{0} connexion(s)', { 0: connexions.connexions })}
            icone={SignIn}
            accent={connexions.echecs > 0 ? 'danger' : 'succes'}
            chargement={connexionsEtat.statut === 'chargement'}
          />
        )}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        {voitAppareils && (
          <Card
            titre={tr('Téléphones à relancer')}
            description={tr('Actifs, mais sans synchronisation depuis plus de 24 heures.')}
            icone={DeviceMobileSlash}
            actions={
              <LienVers vers="/administration/appareils">{tr('Tous les appareils')}</LienVers>
            }
          >
            <ContenuAsynchrone
              etat={appareilsEtat}
              estVide={() => appareils.aRelancer.length === 0}
              vide={
                <p className="text-sm text-texte-secondaire">
                  {tr('Tous les téléphones actifs sont à jour.')}
                </p>
              }
              compact
            >
              {() => (
                <ul className="flex flex-col gap-2">
                  {appareils.aRelancer.slice(0, LIGNES_APERCU).map((appareil) => (
                    <li
                      key={appareil.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-controle border border-bordure px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-texte">
                          {appareil.nomUtilisateur}
                        </p>
                        <p className="text-xs text-texte-secondaire">{appareil.plateforme}</p>
                      </div>
                      <StatusPill
                        ton="alerte"
                        taille="sm"
                        libelle={
                          appareil.derniereSynchronisation
                            ? formatDateHeure(appareil.derniereSynchronisation)
                            : LIBELLE_FRAICHEUR[
                                fraicheurSynchro(appareil.derniereSynchronisation, maintenant)
                              ]
                        }
                      />
                    </li>
                  ))}
                </ul>
              )}
            </ContenuAsynchrone>
          </Card>
        )}

        {voitAudit && (
          <Card
            titre={tr('Dernières actions')}
            description={tr("Connexions et actions d'administration, les plus récentes d'abord.")}
            icone={ClockCounterClockwise}
            actions={<LienVers vers="/administration/audit">{tr("Journal d'audit")}</LienVers>}
          >
            <ContenuAsynchrone etat={auditEtat} compact>
              {(entrees) => (
                <ul className="flex flex-col gap-2">
                  {entrees.map((entree) => (
                    <li
                      key={entree.id}
                      className="flex flex-col gap-1 rounded-controle border border-bordure px-3 py-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill
                          ton={tonAction(entree.action)}
                          taille="sm"
                          libelle={libelleAction(entree.action)}
                        />
                        <span className="text-xs text-texte-secondaire">
                          {formatDateHeure(entree.horodatage)}
                        </span>
                      </div>
                      <p className="text-sm text-texte">{entree.resume}</p>
                    </li>
                  ))}
                </ul>
              )}
            </ContenuAsynchrone>
          </Card>
        )}

        {voitComptes && (
          <Card
            titre={tr('Comptes par rôle')}
            description={tr('{0} actif(s), {1} désactivé(s).', {
              0: comptes.actifs,
              1: comptes.inactifs,
            })}
            icone={UsersThree}
            actions={<LienVers vers="/administration/comptes">{tr('Gérer les comptes')}</LienVers>}
          >
            <ContenuAsynchrone etat={comptesEtat} compact>
              {() => (
                <ul className="flex flex-col divide-y divide-bordure">
                  {comptes.parRole.map(({ role, nombre }) => (
                    <li
                      key={role ?? 'sans-acces'}
                      className="flex items-center justify-between py-2 text-sm"
                    >
                      <span className="text-texte">{libelleRoleCompte(role)}</span>
                      <span className="font-semibold tabular-nums text-marine">{nombre}</span>
                    </li>
                  ))}
                </ul>
              )}
            </ContenuAsynchrone>
          </Card>
        )}

        {voitUsage && (
          <Card
            titre={tr('Usage du pilote ({0} jours)', { 0: PERIODES_USAGE[0] })}
            description={tr('Saisies et synchronisations, en totaux seulement.')}
            actions={<LienVers vers="/administration/usage">{tr('Autres périodes')}</LienVers>}
            sansRemplissage
          >
            <ContenuAsynchrone etat={usageEtat} estVide={(donnees) => donnees === null} compact>
              {(usage) =>
                usage ? (
                  <TableauIndicateurs intitule={tr('Usage du pilote')} lignes={usage.lignes} />
                ) : null
              }
            </ContenuAsynchrone>
          </Card>
        )}
      </div>
    </div>
  )
}
