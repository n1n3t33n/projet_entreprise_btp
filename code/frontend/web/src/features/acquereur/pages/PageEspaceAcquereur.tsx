/*
  Espace acquéreur (UC-5, EF-ACQ-01/02). Charte § 9.2, phase 2, LECTURE SEULE.

  Ltr('acquéreur voit l')avancement de SON logement (EF-ACQ-01) et les étapes
  franchies qui lui ont été notifiées (EF-ACQ-02). Rien n'est modifiable : le
  rôle consulte sans jamais saisir. La vue est simplifiée (UC-5 : « avancement
  simplifié d'un logement ») — pas de charge de contrôle, pas de détail
  d'exécution, pas de motif de blocage interne.

  Le logement affiché est celui du compte connecté : son périmètre le détermine
  (EF-AUT-02). L'écran ne propose donc aucun choix de logement.
*/

import { useMemo, useState } from 'react'
import { BellRinging, HouseLine } from '@phosphor-icons/react'
import {
  Button,
  Card,
  type ColonneTable,
  EtatErreur,
  IndicateurEnLigne,
  JaugeProgression,
  StatusPill,
  Table,
  useToast,
} from '@/components/ui'
import { EnTetePage } from '@/components/templates'
import { chargerAvancementLogement, chargerNotificationsAcquereur } from '@/features/acquereur/api'
import { ParcoursLogement } from '@/features/acquereur/components/ParcoursLogement'
import { LIBELLE_STATUT_ETAPE, TON_STATUT_ETAPE } from '@/features/avancement/presentation/libelles'
import { marquerLue } from '@/features/notifications'
import { messageErreurApi } from '@/lib/api/erreurs'
import { formatDate } from '@/lib/format'
import { useRequete } from '@/lib/hooks/useRequete'
import type { EtapeAcquereur } from '@/features/acquereur/types/domaine'
import { tr } from '@/i18n/tr'
import { IllustrationChantier } from '@/components/illustrations'

export function PageEspaceAcquereur() {
  const logementEtat = useRequete(chargerAvancementLogement, [])
  const notificationsEtat = useRequete(chargerNotificationsAcquereur, [])
  const { afficherToast } = useToast()
  const [lectureEnCours, setLectureEnCours] = useState<string | null>(null)

  // Lue par POST /notifications/{id}/lecture, comme dans la cloche (F-16).
  async function marquerCommeLue(idNotification: string) {
    setLectureEnCours(idNotification)
    try {
      await marquerLue(idNotification)
      notificationsEtat.recharger()
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr('La notification n’a pas pu être marquée lue'),
        message: messageErreurApi(erreur),
      })
    } finally {
      setLectureEnCours(null)
    }
  }

  const logement = logementEtat.donnees
  const notifications = useMemo(() => notificationsEtat.donnees ?? [], [notificationsEtat.donnees])

  const colonnes: ColonneTable<EtapeAcquereur>[] = [
    {
      cle: 'etape',
      entete: tr('Étape'),
      rendu: (etape) => (
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: etape.couleurCorpsEtat }}
            aria-hidden
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-marine">{etape.libelleEtape}</p>
            <p className="truncate text-xs text-texte-secondaire">{etape.libelleCorpsEtat}</p>
          </div>
        </div>
      ),
    },
    {
      cle: 'statut',
      entete: tr('État'),
      alignement: 'centre',
      largeur: '11rem',
      rendu: (etape) => (
        <StatusPill
          ton={TON_STATUT_ETAPE[etape.statut]}
          libelle={LIBELLE_STATUT_ETAPE[etape.statut]}
        />
      ),
    },
    {
      cle: 'franchissement',
      entete: tr('Franchie le'),
      largeur: '9rem',
      rendu: (etape) => formatDate(etape.dateFranchissement),
    },
  ]

  if (logementEtat.statut === 'erreur') {
    return (
      <div className="flex min-w-0 flex-col gap-6">
        <EnTetePage titre={tr('Mon logement')} niveauTitre={2} />
        <Card titre={tr('Avancement indisponible')}>
          <EtatErreur message={logementEtat.erreur} onReessayer={logementEtat.recharger} compact />
        </Card>
      </div>
    )
  }

  const chargement = logementEtat.statut === 'chargement' || logementEtat.statut === 'attente'

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <EnTetePage
        titre={tr('Mon logement')}
        description={tr("Suivez l'avancement de votre logement")}
        niveauTitre={2}
        etiquette={
          logement ? (
            <StatusPill
              ton="information"
              taille="sm"
              icone={HouseLine}
              libelle={`${logement.numeroLogement} · ${logement.libelleTypeLogement}`}
            />
          ) : undefined
        }
      />

      <Card
        repere="avancement-global"
        titre={tr('Avancement global')}
        description={
          logement?.dateLivraisonPrevue
            ? tr('Livraison prévue : {0}', { 0: formatDate(logement.dateLivraisonPrevue) })
            : undefined
        }
      >
        {chargement || !logement ? (
          <IndicateurEnLigne hauteur="h-6" />
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-6">
              <div className="min-w-0 flex-1">
                <JaugeProgression
                  valeur={logement.pourcentageValide}
                  valeurSecondaire={logement.pourcentageDeclare}
                  libelleValeur={tr('Validé')}
                  libelleValeurSecondaire={tr('Annoncé')}
                />
              </div>
              <IllustrationChantier className="hidden w-40 shrink-0 sm:block" />
            </div>
            {logement.etapes.length > 0 && <ParcoursLogement logement={logement} />}
          </div>
        )}
      </Card>

      <Card repere="etapes-logement" titre={tr('Les étapes de votre logement')} sansRemplissage>
        <div className="px-5 py-5">
          <Table
            intitule={tr('Étapes du logement')}
            colonnes={colonnes}
            lignes={logement?.etapes ?? []}
            cleLigne={(etape) => etape.idEtape}
            chargement={chargement}
            messageVide={tr('Aucune étape à afficher pour le moment.')}
            lectureSeule
          />
        </div>
      </Card>

      <Card
        titre={tr('Étapes franchies')}
        description={tr('Les jalons de votre logement, au fur et à mesure')}
        icone={BellRinging}
      >
        {notifications.length === 0 ? (
          <p className="text-sm text-texte-secondaire">
            {tr('Vous serez informé ici à chaque étape franchie de votre logement.')}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                className="flex items-center justify-between gap-3 rounded-controle border border-bordure px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-texte">
                    {notification.libelleEtape}
                  </p>
                  <p className="text-xs text-texte-secondaire">
                    {tr('Franchie le {0}', { 0: formatDate(notification.dateFranchissement) })}
                  </p>
                </div>
                {!notification.lue && (
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusPill ton="information" taille="sm" libelle={tr('Nouveau')} />
                    <Button
                      variante="discret"
                      taille="sm"
                      enChargement={lectureEnCours === notification.id}
                      onClick={() => void marquerCommeLue(notification.id)}
                    >
                      {tr('Marquer comme lue')}
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
