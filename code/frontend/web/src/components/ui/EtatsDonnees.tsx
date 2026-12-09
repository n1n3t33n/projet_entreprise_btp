/*
  États d'une donnée chargée depuis le serveur : attente, succès, erreur, vide.

  Tous les écrans affichent ces quatre états de la même manière, ce qui évite
  qu'un module montre un squelette, un autre un texte et un troisième rien du
  tout. La règle de temps de l'attente (rien avant 2 s, un indicateur jusqu'à
  5 s, puis une phrase) vient de `lib/chargement/paliers` ; ce fichier ne fait
  que la dessiner.

  - `IndicateurAttente` : l'attente seule, réutilisable dans un tableau ou une
    carte.
  - `EtatVide` et `EtatErreur` : les deux issues sans contenu.
  - `ContenuAsynchrone` : choisit lui-même l'état à afficher à partir du
    résultat de `useRequete`, puis confie les données à l'écran.
*/

import type { ReactNode } from 'react'
import { ArrowClockwise, Tray, WarningCircle } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { palierPourDuree, rangMessage } from '@/lib/chargement/paliers'
import { useDureeAttente } from '@/lib/hooks/useDureeAttente'
import type { EtatRequete } from '@/lib/hooks/useRequete'
import { cn } from '@/lib/cn'
import { tr } from '@/i18n/tr'

/** Phrases par défaut au-delà de cinq secondes d'attente, dans l'ordre. */
function messagesParDefaut(): string[] {
  return [
    tr('Récupération des données du chantier…'),
    tr('Encore un instant, la réponse arrive.'),
    tr('La connexion semble lente. Les données s’afficheront dès leur arrivée.'),
  ]
}

type IndicateurAttenteProps = {
  /** Vrai pendant l'attente ; l'horloge repart de zéro à chaque attente. */
  actif: boolean
  /** Phrases affichées au-delà de cinq secondes, dans l'ordre. */
  messages?: string[]
  /** Variante resserrée, pour une carte ou une ligne de tableau. */
  compact?: boolean
  /**
   * Hauteur minimale à réserver (valeur CSS), quand elle doit égaler celle du
   * contenu attendu : un tableau réserve ainsi la hauteur d'une page de lignes.
   */
  hauteurMin?: string
  className?: string
}

/**
 * Attente d'une donnée, selon sa durée.
 *
 * La zone garde sa hauteur pendant les deux premières secondes, même vide :
 * le contenu qui arrive ne fait donc pas sauter la page.
 */
export function IndicateurAttente({
  actif,
  messages,
  compact = false,
  hauteurMin,
  className,
}: IndicateurAttenteProps) {
  const duree = useDureeAttente(actif)
  if (!actif) {
    return null
  }

  const palier = palierPourDuree(duree)
  const phrases = messages ?? messagesParDefaut()
  const phrase = phrases[rangMessage(duree, phrases.length)]

  return (
    <div
      role="status"
      aria-busy="true"
      style={hauteurMin ? { minHeight: hauteurMin } : undefined}
      className={cn(
        'flex flex-col items-center justify-center gap-3 text-center',
        compact ? 'min-h-24 py-4' : 'min-h-48 py-10',
        className,
      )}
    >
      {palier === 'silence' ? (
        // Rien de visible, mais les lecteurs d'écran savent qu'on attend.
        <span className="sr-only">{tr('Chargement en cours')}</span>
      ) : (
        <>
          <span aria-hidden="true" className="indicateur-rotation animate-apparition" />
          {palier === 'message' ? (
            // `role="status"` annonce déjà les changements : pas d'aria-live en double.
            <p key={phrase} className="animate-apparition max-w-sm text-sm text-texte-secondaire">
              {phrase}
            </p>
          ) : (
            <span className="sr-only">{tr('Chargement en cours')}</span>
          )}
        </>
      )}
    </div>
  )
}

type IndicateurEnLigneProps = {
  /** Hauteur réservée, en classe Tailwind (`h-9` par défaut) : rien ne saute. */
  hauteur?: string
  className?: string
}

/**
 * Attente d'une petite valeur (chiffre d'un indicateur, jauge) : une place
 * réservée, vide avant 2 s, puis un petit indicateur. Pas de phrase : la
 * place manque, et l'écran qui la contient porte déjà son propre titre.
 */
export function IndicateurEnLigne({ hauteur = 'h-9', className }: IndicateurEnLigneProps) {
  const duree = useDureeAttente(true)
  const visible = palierPourDuree(duree) !== 'silence'

  return (
    <div role="status" aria-busy="true" className={cn('flex items-center', hauteur, className)}>
      {visible && (
        <span
          aria-hidden="true"
          className="indicateur-rotation indicateur-petit animate-apparition"
        />
      )}
      <span className="sr-only">{tr('Chargement en cours')}</span>
    </div>
  )
}

type EtatVideProps = {
  /** Phrase principale, qui dit ce qui manque. */
  titre: string
  /** Précision : pourquoi c'est vide, ou comment le remplir. */
  description?: string
  /** Illustration à la place de l'icône par défaut. */
  illustration?: ReactNode
  /** Action pour sortir de l'état vide (créer, retirer un filtre). */
  action?: ReactNode
  compact?: boolean
  className?: string
}

/** Aucune donnée à afficher : on le dit, et on propose la suite si elle existe. */
export function EtatVide({
  titre,
  description,
  illustration,
  action,
  compact = false,
  className,
}: EtatVideProps) {
  return (
    <div
      className={cn(
        'animate-apparition flex flex-col items-center justify-center gap-2 text-center',
        compact ? 'py-6' : 'py-12',
        className,
      )}
    >
      {illustration ?? (
        <span className="mb-1 grid size-12 place-items-center rounded-full bg-fond-alt text-texte-attenue">
          <Tray size={24} aria-hidden="true" />
        </span>
      )}
      <p className="font-semibold text-texte">{titre}</p>
      {description && <p className="max-w-sm text-sm text-texte-secondaire">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

type EtatErreurProps = {
  /** Message d'erreur, déjà lisible par un utilisateur. */
  message: string
  /** Relance le chargement ; sans elle, aucun bouton n'est proposé. */
  onReessayer?: () => void
  compact?: boolean
  className?: string
}

/** Échec du chargement : message clair et moyen de réessayer. */
export function EtatErreur({ message, onReessayer, compact = false, className }: EtatErreurProps) {
  return (
    <div
      role="alert"
      className={cn(
        'animate-apparition flex flex-col items-center justify-center gap-2 text-center',
        compact ? 'py-6' : 'py-12',
        className,
      )}
    >
      <span className="mb-1 grid size-12 place-items-center rounded-full bg-danger/10 text-danger">
        <WarningCircle size={24} aria-hidden="true" />
      </span>
      <p className="font-semibold text-texte">{tr('Le chargement a échoué')}</p>
      <p className="max-w-sm text-sm text-texte-secondaire">{message}</p>
      {onReessayer && (
        <Button variante="secondaire" taille="sm" className="mt-2" onClick={onReessayer}>
          <ArrowClockwise size={16} aria-hidden="true" />
          {tr('Réessayer')}
        </Button>
      )}
    </div>
  )
}

type ContenuAsynchroneProps<T> = {
  /** Résultat de `useRequete`. */
  etat: EtatRequete<T> & { recharger?: () => void }
  /** Dessine les données une fois reçues. */
  children: (donnees: T) => ReactNode
  /** Dit si les données reçues sont vides ; par défaut, un tableau sans élément. */
  estVide?: (donnees: T) => boolean
  /** Contenu de l'état vide ; par défaut, un message générique. */
  vide?: ReactNode
  /** Phrases d'attente propres à l'écran. */
  messagesAttente?: string[]
  compact?: boolean
}

function estTableauVide(donnees: unknown): boolean {
  return Array.isArray(donnees) && donnees.length === 0
}

/**
 * Affiche l'état d'une donnée chargée : attente, erreur, vide ou contenu.
 *
 * Pendant un rechargement (changement de filtre), les données précédentes
 * restent affichées : `useRequete` les conserve, on évite ainsi le clignotement.
 */
export function ContenuAsynchrone<T>({
  etat,
  children,
  estVide = estTableauVide,
  vide,
  messagesAttente,
  compact = false,
}: ContenuAsynchroneProps<T>) {
  if (etat.statut === 'erreur') {
    return <EtatErreur message={etat.erreur} onReessayer={etat.recharger} compact={compact} />
  }

  if (etat.donnees === null) {
    return <IndicateurAttente actif messages={messagesAttente} compact={compact} />
  }

  if (estVide(etat.donnees)) {
    return vide ?? <EtatVide titre={tr('Aucune donnée à afficher.')} compact={compact} />
  }

  return <div className="animate-apparition">{children(etat.donnees)}</div>
}
