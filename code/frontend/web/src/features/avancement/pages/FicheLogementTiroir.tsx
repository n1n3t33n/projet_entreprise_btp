/*
  Détail d'un logement en tiroir, avec maître-détail interne :
  - la liste ordonnée de ses étapes ;
  - le détail d'une étape sélectionnée : historique complet (EF-AVA-10),
    validation ou rejet (EF-AVA-06), déclaration de blocage (EF-AVA-05).

  Tout tient dans un seul tiroir : sélectionner une étape remplace la liste par
  son détail, avec un retour. Les formulaires de rejet et de blocage sont en
  ligne dans le détail — pas de fenêtre empilée sur le tiroir.

  Le contrôle auteur ≠ validateur (RG-D11) est appliqué ici, à partir du
  compte connecté : on ne peut pas valider une étape qu'on a soi-même déclarée
  terminée, même avec le droit de valider (le serveur le refuse aussi, 403).
  Un blocage « manque de matériel » exige l'article manquant (RG-A10).
  Les refus du serveur (403, 409) s'affichent avec leur message.
*/

import { useMemo, useState, type FormEvent } from 'react'
import {
  Button,
  type ColonneTable,
  Drawer,
  EtatErreur,
  FormField,
  IndicateurAttente,
  Input,
  Select,
  StatusPill,
  Table,
  useToast,
} from '@/components/ui'
import { BarreAvancement } from '@/features/avancement/components/BarreAvancement'
import {
  declarerBlocage,
  listerEtapesLogement,
  listerEvenementsEtape,
  validerEtape,
} from '@/features/avancement/api'
import { useRequete, type EtatRequete } from '@/lib/hooks/useRequete'
import { useSession } from '@/app/session-context'
import type { CapacitesAvancement } from '@/features/avancement/config/capacites'
import { listerArticles } from '@/features/referentiels/api'
import type { ArticleVue } from '@/features/referentiels/types'
import { messageErreurApi } from '@/lib/api/erreurs'
import { formatDate, formatDateHeure } from '@/lib/format'
import { LIBELLE_STATUT_ETAPE, TON_STATUT_ETAPE } from '@/features/avancement/presentation/libelles'
import type { EvenementExecution, LigneEtape, MotifBlocage } from '@/features/avancement/types'
import { tr } from '@/i18n/tr'

export type CibleLogement = {
  idLogement: string
  numero: string
  idEtapeInitiale: string | null
}

export type FicheLogementTiroirProps = {
  cible: CibleLogement | null
  capacites: CapacitesAvancement
  motifs: MotifBlocage[]
  onFermer: () => void
  /** Rafraîchit le suivi et les files après une validation ou un blocage. */
  onChangement: () => void
}

export function FicheLogementTiroir({
  cible,
  capacites,
  motifs,
  onFermer,
  onChangement,
}: FicheLogementTiroirProps) {
  return (
    <Drawer
      ouvert={cible !== null}
      onFermer={onFermer}
      titre={cible ? tr('Logement {0}', { 0: cible.numero }) : ''}
      description={tr('Avancement et étapes')}
      largeur="lg"
      pied={
        <Button variante="secondaire" onClick={onFermer}>
          {tr('Fermer')}
        </Button>
      }
    >
      {cible && (
        <ContenuLogement
          key={cible.idLogement}
          cible={cible}
          capacites={capacites}
          motifs={motifs}
          onChangement={onChangement}
        />
      )}
    </Drawer>
  )
}

type ContenuLogementProps = {
  cible: CibleLogement
  capacites: CapacitesAvancement
  motifs: MotifBlocage[]
  onChangement: () => void
}

function ContenuLogement({ cible, capacites, motifs, onChangement }: ContenuLogementProps) {
  const etapesEtat = useRequete(() => listerEtapesLogement(cible.idLogement), [cible.idLogement])
  const [idEtapeSel, setIdEtapeSel] = useState<string | null>(cible.idEtapeInitiale)

  // Mémoïsé : `?? []` seul créerait un nouveau tableau à chaque rendu, ce qui
  // invaliderait le `useMemo` de calcul d'avancement ci-dessous (avertissement
  // react-hooks/exhaustive-deps relevé à l'étape 6, corrigé à l'étape 8).
  const etapes = useMemo(() => etapesEtat.donnees ?? [], [etapesEtat.donnees])
  const etapeSelectionnee = etapes.find((etape) => etape.idEtape === idEtapeSel) ?? null

  const { declare, valide } = useMemo(() => calculerAvancement(etapes), [etapes])

  function apresAction() {
    etapesEtat.recharger()
    onChangement()
    setIdEtapeSel(null)
  }

  if (etapesEtat.statut === 'erreur') {
    return <EtatErreur message={etapesEtat.erreur} onReessayer={etapesEtat.recharger} compact />
  }

  if (etapeSelectionnee) {
    return (
      <DetailEtape
        key={etapeSelectionnee.idEtape}
        etape={etapeSelectionnee}
        capacites={capacites}
        motifs={motifs}
        onRetour={() => setIdEtapeSel(null)}
        onAction={apresAction}
      />
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <BarreAvancement pourcentageDeclare={declare} pourcentageValide={valide} />
      <ListeEtapes
        etapes={etapes}
        chargement={etapesEtat.statut === 'chargement'}
        onVoir={(etape) => setIdEtapeSel(etape.idEtape)}
      />
    </div>
  )
}

function calculerAvancement(etapes: LigneEtape[]): { declare: number; valide: number } {
  const total = etapes.reduce((somme, etape) => somme + etape.poidsEffectif, 0)
  if (total <= 0) {
    return { declare: 0, valide: 0 }
  }
  const declarePoids = etapes
    .filter((etape) => etape.statut === 'terminee_declaree' || etape.statut === 'validee')
    .reduce((somme, etape) => somme + etape.poidsEffectif, 0)
  const validePoids = etapes
    .filter((etape) => etape.statut === 'validee')
    .reduce((somme, etape) => somme + etape.poidsEffectif, 0)
  return { declare: (declarePoids / total) * 100, valide: (validePoids / total) * 100 }
}

function PastilleCorps({ couleur, libelle }: { couleur: string; libelle: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: couleur }} aria-hidden />
      {libelle}
    </span>
  )
}

function ListeEtapes({
  etapes,
  chargement,
  onVoir,
}: {
  etapes: LigneEtape[]
  chargement: boolean
  onVoir: (etape: LigneEtape) => void
}) {
  const colonnes: ColonneTable<LigneEtape>[] = [
    {
      cle: 'ordre',
      entete: '#',
      largeur: '3rem',
      rendu: (etape) => <span className="text-texte-secondaire">{etape.ordre}</span>,
    },
    {
      cle: 'etape',
      entete: tr('Étape'),
      rendu: (etape) => (
        <div className="flex flex-col">
          <span className="font-medium text-texte">{etape.libelleEtape}</span>
          <PastilleCorps couleur={etape.couleurCorpsEtat} libelle={etape.libelleCorpsEtat} />
        </div>
      ),
    },
    {
      cle: 'statut',
      entete: tr('Statut'),
      largeur: '11rem',
      rendu: (etape) => (
        <div className="flex flex-col gap-1">
          <StatusPill
            taille="sm"
            ton={TON_STATUT_ETAPE[etape.statut]}
            libelle={LIBELLE_STATUT_ETAPE[etape.statut]}
          />
          {etape.enRetard && <StatusPill taille="sm" ton="alerte" libelle={tr('En retard')} />}
        </div>
      ),
    },
    {
      cle: 'action',
      entete: '',
      alignement: 'droite',
      largeur: '6rem',
      rendu: (etape) => (
        <Button variante="discret" taille="sm" onClick={() => onVoir(etape)}>
          {tr('Détail')}
        </Button>
      ),
    },
  ]

  return (
    <Table
      intitule={tr('Étapes du logement')}
      colonnes={colonnes}
      lignes={etapes}
      cleLigne={(etape) => etape.idEtape}
      chargement={chargement}
      messageVide={tr('Aucune étape pour ce logement.')}
    />
  )
}

type DetailEtapeProps = {
  etape: LigneEtape
  capacites: CapacitesAvancement
  motifs: MotifBlocage[]
  onRetour: () => void
  onAction: () => void
}

function DetailEtape({ etape, capacites, motifs, onRetour, onAction }: DetailEtapeProps) {
  const { afficherToast } = useToast()
  const evenementsEtat = useRequete(() => listerEvenementsEtape(etape.idEtape), [etape.idEtape])
  const [mode, setMode] = useState<'aucun' | 'rejet' | 'blocage'>('aucun')
  const [motifRejet, setMotifRejet] = useState('')
  const [codeBlocage, setCodeBlocage] = useState('')
  const [commentaireBlocage, setCommentaireBlocage] = useState('')
  const [idArticle, setIdArticle] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)
  const { session } = useSession()

  const motifChoisi = motifs.find((motif) => motif.codeMotif === codeBlocage)
  const articleRequis = motifChoisi?.requiertArticle ?? false
  // Le catalogue n'est demandé que si le motif choisi exige un article.
  const articlesEtat = useRequete(
    () => (articleRequis ? listerArticles() : Promise.resolve<ArticleVue[]>([])),
    [articleRequis],
  )

  const estAuteur =
    etape.idAuteurDeclaration !== null && etape.idAuteurDeclaration === session?.utilisateur.id
  const peutEtreValidee = etape.statut === 'terminee_declaree' && etape.controleRequis
  const peutEtreBloquee = etape.statut === 'en_cours' || etape.statut === 'a_faire'
  const motifsActifs = motifs.filter((motif) => motif.actif)

  async function valider() {
    setEnCours(true)
    try {
      await validerEtape({ idEtape: etape.idEtape, decision: 'valider', motif: null })
      afficherToast({ ton: 'succes', titre: tr('Étape validée') })
      onAction()
    } catch (erreurAppel) {
      afficherToast({
        ton: 'danger',
        titre: tr('La validation a échoué'),
        message: messageErreurApi(erreurAppel),
      })
    } finally {
      setEnCours(false)
    }
  }

  async function confirmerRejet(evenement: FormEvent) {
    evenement.preventDefault()
    if (motifRejet.trim() === '') {
      setErreur(tr('Le motif du rejet est obligatoire.'))
      return
    }
    setErreur(null)
    setEnCours(true)
    try {
      await validerEtape({ idEtape: etape.idEtape, decision: 'rejeter', motif: motifRejet.trim() })
      afficherToast({
        ton: 'succes',
        titre: tr('Étape rejetée'),
        message: tr('Renvoyée en cours.'),
      })
      onAction()
    } catch (erreurAppel) {
      afficherToast({
        ton: 'danger',
        titre: tr('Le rejet a échoué'),
        message: messageErreurApi(erreurAppel),
      })
    } finally {
      setEnCours(false)
    }
  }

  async function confirmerBlocage(evenement: FormEvent) {
    evenement.preventDefault()
    if (codeBlocage === '') {
      setErreur(tr('Choisir un motif de blocage.'))
      return
    }
    if (articleRequis && idArticle === '') {
      setErreur(tr('Choisir l’article manquant.'))
      return
    }
    setErreur(null)
    setEnCours(true)
    try {
      await declarerBlocage({
        idEtape: etape.idEtape,
        codeMotif: codeBlocage,
        commentaire: commentaireBlocage.trim() === '' ? null : commentaireBlocage.trim(),
        idArticle: articleRequis ? idArticle : null,
      })
      afficherToast({ ton: 'succes', titre: tr('Étape déclarée bloquée') })
      onAction()
    } catch (erreurAppel) {
      afficherToast({
        ton: 'danger',
        titre: tr('La déclaration a échoué'),
        message: messageErreurApi(erreurAppel),
      })
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <button
        type="button"
        onClick={onRetour}
        className="self-start text-sm font-medium text-sarcelle hover:underline"
      >
        {tr('← Retour aux étapes')}
      </button>

      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-marine">{etape.libelleEtape}</h3>
            <PastilleCorps couleur={etape.couleurCorpsEtat} libelle={etape.libelleCorpsEtat} />
          </div>
          <StatusPill
            ton={TON_STATUT_ETAPE[etape.statut]}
            libelle={LIBELLE_STATUT_ETAPE[etape.statut]}
          />
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <Donnee intitule={tr('Date prévue')} valeur={formatDate(etape.datePrevue)} />
          <Donnee
            intitule={tr('Déclarée terminée le')}
            valeur={formatDate(etape.dateFinDeclaree)}
          />
          <Donnee intitule={tr('Validée le')} valeur={formatDate(etape.dateValidation)} />
          <Donnee intitule={tr('Déclarée par')} valeur={etape.nomAuteurDeclaration ?? '—'} />
        </dl>

        {etape.enRetard && (
          <p className="rounded-controle bg-or-clair px-3 py-2 text-sm text-or">
            {tr('Date prévue dépassée : étape en retard.')}
          </p>
        )}
      </div>

      {/* Zone d'actions, selon le statut, les capacités et RG-D11. */}
      {peutEtreValidee && capacites.peutValider && (
        <div className="rounded-carte border border-bordure p-4">
          {estAuteur ? (
            <p className="text-sm text-texte-secondaire">
              {tr(
                'Vous avez déclaré cette étape terminée : vous ne pouvez pas la valider vous-même (séparation des tâches). Un autre responsable doit la contrôler.',
              )}
            </p>
          ) : mode === 'rejet' ? (
            <form onSubmit={confirmerRejet} className="flex flex-col gap-3" noValidate>
              <FormField libelle={tr('Motif du rejet')} requis erreur={erreur ?? undefined}>
                {(champ) => (
                  <Input
                    {...champ}
                    invalide={Boolean(erreur)}
                    value={motifRejet}
                    onChange={(e) => setMotifRejet(e.target.value)}
                  />
                )}
              </FormField>
              <div className="flex gap-2">
                <Button variante="danger" type="submit" enChargement={enCours}>
                  {tr('Confirmer le rejet')}
                </Button>
                <Button variante="secondaire" onClick={() => setMode('aucun')} disabled={enCours}>
                  {tr('Annuler')}
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-texte">{tr('Étape à contrôler')}</p>
              <div className="flex gap-2">
                <Button variante="primaire" onClick={valider} enChargement={enCours}>
                  {tr("Valider l'étape")}
                </Button>
                <Button variante="secondaire" onClick={() => setMode('rejet')} disabled={enCours}>
                  {tr('Rejeter')}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {peutEtreBloquee && capacites.peutDeclarerBlocage && (
        <div className="rounded-carte border border-bordure p-4">
          {mode === 'blocage' ? (
            <form onSubmit={confirmerBlocage} className="flex flex-col gap-3" noValidate>
              <FormField libelle={tr('Motif du blocage')} requis erreur={erreur ?? undefined}>
                {(champ) => (
                  <Select
                    {...champ}
                    invalide={Boolean(erreur)}
                    value={codeBlocage}
                    onChange={(e) => setCodeBlocage(e.target.value)}
                  >
                    <option value="">— Choisir un motif —</option>
                    {motifsActifs.map((motif) => (
                      <option key={motif.codeMotif} value={motif.codeMotif}>
                        {motif.libelle}
                      </option>
                    ))}
                  </Select>
                )}
              </FormField>
              {articleRequis && (
                <FormField libelle={tr('Article manquant')} requis>
                  {(champ) => (
                    <Select
                      {...champ}
                      value={idArticle}
                      disabled={articlesEtat.statut === 'chargement'}
                      onChange={(e) => setIdArticle(e.target.value)}
                    >
                      <option value="">{tr('— Choisir un article —')}</option>
                      {(articlesEtat.donnees ?? [])
                        .filter((article) => article.actif)
                        .map((article) => (
                          <option key={article.id} value={article.id}>
                            {article.code} · {article.designation}
                          </option>
                        ))}
                    </Select>
                  )}
                </FormField>
              )}
              <FormField libelle={tr('Commentaire')} aide={tr('Facultatif.')}>
                {(champ) => (
                  <Input
                    {...champ}
                    value={commentaireBlocage}
                    onChange={(e) => setCommentaireBlocage(e.target.value)}
                  />
                )}
              </FormField>
              <div className="flex gap-2">
                <Button variante="danger" type="submit" enChargement={enCours}>
                  {tr('Déclarer bloquée')}
                </Button>
                <Button variante="secondaire" onClick={() => setMode('aucun')} disabled={enCours}>
                  {tr('Annuler')}
                </Button>
              </div>
            </form>
          ) : (
            <Button variante="secondaire" onClick={() => setMode('blocage')}>
              {tr('Déclarer cette étape bloquée')}
            </Button>
          )}
        </div>
      )}

      <HistoriqueEtape etat={evenementsEtat} />
    </div>
  )
}

function Donnee({ intitule, valeur }: { intitule: string; valeur: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-texte-secondaire">
        {intitule}
      </dt>
      <dd className="mt-0.5 text-texte">{valeur}</dd>
    </div>
  )
}

function HistoriqueEtape({
  etat,
}: {
  etat: EtatRequete<EvenementExecution[]> & { recharger: () => void }
}) {
  if (etat.statut === 'erreur') {
    return <EtatErreur message={etat.erreur} onReessayer={etat.recharger} compact />
  }
  const evenements = etat.donnees ?? []

  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold text-texte">{tr("Historique de l'étape")}</h4>
      {etat.statut === 'chargement' && evenements.length === 0 ? (
        <IndicateurAttente actif compact />
      ) : evenements.length === 0 ? (
        <p className="text-sm text-texte-secondaire">{tr('Aucun événement.')}</p>
      ) : (
        <ol className="flex flex-col gap-3 border-l border-bordure pl-4">
          {evenements.map((evenement) => (
            <li key={evenement.uuid} className="relative">
              <span
                className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-sarcelle"
                aria-hidden
              />
              <p className="text-sm text-texte">
                {evenement.statutAvant
                  ? `${LIBELLE_STATUT_ETAPE[evenement.statutAvant]} → ${LIBELLE_STATUT_ETAPE[evenement.statutApres]}`
                  : LIBELLE_STATUT_ETAPE[evenement.statutApres]}
                {evenement.estDelegation && tr(' (délégation)')}
              </p>
              <p className="text-xs text-texte-secondaire">
                {formatDateHeure(evenement.horodatageServeur)} · {evenement.nomAuteur}
                {evenement.nomPourLeCompteDe && tr(' pour {0}', { 0: evenement.nomPourLeCompteDe })}
              </p>
              {evenement.commentaire && (
                <p className="mt-0.5 text-xs text-texte">« {evenement.commentaire} »</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
