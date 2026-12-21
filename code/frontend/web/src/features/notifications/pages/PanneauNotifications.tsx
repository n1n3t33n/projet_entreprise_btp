/*
  Panneau des notifications (EF-NOT-01), ouvert depuis la cloche de la barre
  du haut. Les non lues sont marquées ; cliquer une notification la marque
  lue et ouvre l'écran en cause (`calculs/liens`). « Tout marquer lu » vide
  le compteur.
*/

import { useNavigate } from 'react-router-dom'
import { Button, ContenuAsynchrone, Drawer, EtatVide, useToast } from '@/components/ui'
import { listerNotifications, marquerLue, marquerToutesLues } from '@/features/notifications/api'
import { lienNotification } from '@/features/notifications/calculs/liens'
import type { Notification } from '@/features/notifications/types'
import { tr } from '@/i18n/tr'
import { messageErreurApi } from '@/lib/api/erreurs'
import { formatDateHeure } from '@/lib/format'
import { useRequete } from '@/lib/hooks/useRequete'

export type PanneauNotificationsProps = {
  ouvert: boolean
  onFermer: () => void
  /** Appelé après une lecture, pour relire le compteur de la cloche. */
  onLecture: () => void
}

export function PanneauNotifications({ ouvert, onFermer, onLecture }: PanneauNotificationsProps) {
  const navigate = useNavigate()
  const { afficherToast } = useToast()
  const etat = useRequete(
    () => (ouvert ? listerNotifications() : Promise.resolve<Notification[]>([])),
    [ouvert],
  )
  const aDesNonLues = (etat.donnees ?? []).some((notification) => !notification.estLue)

  async function ouvrir(notification: Notification) {
    try {
      if (!notification.estLue) {
        await marquerLue(notification.idNotification)
        onLecture()
      }
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr('La notification n’a pas pu être marquée lue'),
        message: messageErreurApi(erreur),
      })
    }
    const lien = lienNotification(notification)
    if (lien) {
      onFermer()
      navigate(lien)
    } else {
      etat.recharger()
    }
  }

  async function toutLire() {
    try {
      await marquerToutesLues()
      onLecture()
      etat.recharger()
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr('Les notifications n’ont pas pu être marquées lues'),
        message: messageErreurApi(erreur),
      })
    }
  }

  return (
    <Drawer
      ouvert={ouvert}
      onFermer={onFermer}
      titre={tr('Notifications')}
      description={tr('Les plus récentes d’abord.')}
      pied={
        <>
          <Button variante="secondaire" onClick={onFermer}>
            {tr('Fermer')}
          </Button>
          <Button variante="primaire" onClick={() => void toutLire()} disabled={!aDesNonLues}>
            {tr('Tout marquer lu')}
          </Button>
        </>
      }
    >
      <ContenuAsynchrone
        etat={etat}
        compact
        vide={<EtatVide titre={tr('Aucune notification.')} compact />}
      >
        {(notifications) => (
          <ul className="flex flex-col gap-2">
            {notifications.map((notification) => (
              <li key={notification.idNotification}>
                <button
                  type="button"
                  onClick={() => void ouvrir(notification)}
                  className={`w-full rounded-carte border p-3 text-left transition-colors duration-150 hover:bg-fond focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle ${
                    notification.estLue ? 'border-bordure' : 'border-sarcelle/50 bg-sarcelle/5'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-marine">
                      {notification.libelleType}
                    </span>
                    {!notification.estLue && (
                      <span className="text-xs font-medium text-sarcelle">{tr('Non lue')}</span>
                    )}
                  </span>
                  <span className="mt-1 block text-sm text-texte">{notification.message}</span>
                  <span className="mt-1 block text-xs text-texte-secondaire">
                    {formatDateHeure(notification.dateCreation)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ContenuAsynchrone>
    </Drawer>
  )
}
