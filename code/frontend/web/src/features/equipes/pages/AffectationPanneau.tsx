/*
  Onglet « Affectation » (EF-REF-06, EF-AVA-02). Affecte des étapes à un
  membre d'équipe : c'est le seul rattachement du travail à une personne que
  le modèle permet (une fiche de route appartient à un technicien, MPD-5).

  Déroulé : choisir une équipe puis un membre en cours d'appartenance ; ses
  fiches de route s'affichent avec leurs étapes. Qui affecte (responsable
  technique, chef de chantier : `peutAffecter`) choisit un logement, coche
  les étapes encore à faire et peut fixer une date prévue. Le serveur inscrit
  ces étapes sur la fiche du cycle en cours du membre (cycle réglé par le
  paramètre du chantier, RG-A7) et trace toute réaffectation (RG-A3).
*/

import { useMemo, useState } from 'react'
import { ClipboardText } from '@phosphor-icons/react'
import {
  Button,
  Card,
  type ColonneTable,
  FormField,
  Input,
  Select,
  StatusPill,
  Table,
  useToast,
} from '@/components/ui'
import { listerEtapesLogement, listerLogements } from '@/features/avancement/api'
import { LIBELLE_STATUT_ETAPE, TON_STATUT_ETAPE } from '@/features/avancement/presentation/libelles'
import type { LigneEtape } from '@/features/avancement/types/vues'
import {
  affecterEtapes,
  listerEquipes,
  listerFichesTechnicien,
  listerMembres,
} from '@/features/equipes/api'
import { etapesAffectables, membresEnCours } from '@/features/equipes/calculs/equipes'
import {
  LIBELLE_CYCLE,
  LIBELLE_STATUT_FICHE,
  TON_STATUT_FICHE,
} from '@/features/equipes/presentation/libelles'
import type { FicheRouteAffectation, MembreEquipe } from '@/features/equipes/types/domaine'
import { messageErreurApi } from '@/lib/api/erreurs'
import { formatDate } from '@/lib/format'
import { useRequete } from '@/lib/hooks/useRequete'
import { tr } from '@/i18n/tr'

export type AffectationPanneauProps = {
  peutAffecter: boolean
}

export function AffectationPanneau({ peutAffecter }: AffectationPanneauProps) {
  const { afficherToast } = useToast()

  const equipesEtat = useRequete(listerEquipes, [])
  const equipes = useMemo(
    () => (equipesEtat.donnees ?? []).filter((equipe) => equipe.actif),
    [equipesEtat.donnees],
  )
  const [idEquipe, setIdEquipe] = useState('')
  const equipeActive = idEquipe || equipes[0]?.id || ''

  const membresEtat = useRequete(
    () => (equipeActive ? listerMembres(equipeActive) : Promise.resolve<MembreEquipe[]>([])),
    [equipeActive],
  )
  const membres = useMemo(() => membresEnCours(membresEtat.donnees ?? []), [membresEtat.donnees])
  const [idMembre, setIdMembre] = useState('')
  const membreActif = membres.some((membre) => membre.idUtilisateur === idMembre)
    ? idMembre
    : (membres[0]?.idUtilisateur ?? '')

  const fichesEtat = useRequete(
    () =>
      membreActif
        ? listerFichesTechnicien(membreActif)
        : Promise.resolve<FicheRouteAffectation[]>([]),
    [membreActif],
  )
  const fiches = useMemo(() => fichesEtat.donnees ?? [], [fichesEtat.donnees])

  const logementsEtat = useRequete(listerLogements, [])
  const logements = useMemo(() => logementsEtat.donnees ?? [], [logementsEtat.donnees])
  const [idLogement, setIdLogement] = useState('')
  const logementActif = idLogement || logements[0]?.idLogement || ''
  const etapesEtat = useRequete(
    () => (logementActif ? listerEtapesLogement(logementActif) : Promise.resolve<LigneEtape[]>([])),
    [logementActif],
  )
  const etapes = useMemo(() => etapesAffectables(etapesEtat.donnees ?? []), [etapesEtat.donnees])

  const [idsEtapes, setIdsEtapes] = useState<string[]>([])
  // La sélection vit dans le tableau : changer sa clé le remet à zéro après
  // une affectation réussie.
  const [tour, setTour] = useState(0)
  const [datePrevue, setDatePrevue] = useState('')
  const [enCours, setEnCours] = useState(false)

  async function affecter() {
    if (!membreActif || idsEtapes.length === 0) {
      return
    }
    setEnCours(true)
    try {
      const affectees = await affecterEtapes({
        idTechnicien: membreActif,
        idsEtapes,
        datePrevue: datePrevue || null,
      })
      afficherToast({
        ton: 'succes',
        titre: tr('Étapes affectées'),
        message: tr('{0} étape(s) inscrite(s) sur la fiche de route du membre.', {
          0: affectees.length,
        }),
      })
      setIdsEtapes([])
      setTour((valeur) => valeur + 1)
      fichesEtat.recharger()
      etapesEtat.recharger()
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr("L'affectation a échoué"),
        message: messageErreurApi(erreur),
      })
    } finally {
      setEnCours(false)
    }
  }

  const colonnesEtapes: ColonneTable<LigneEtape>[] = [
    {
      cle: 'etape',
      entete: tr('Étape'),
      rendu: (etape) => (
        <span className="text-sm font-medium text-marine">{etape.libelleEtape}</span>
      ),
      triable: true,
      valeurTri: (etape) => etape.ordre,
    },
    {
      cle: 'corps',
      entete: tr("Corps d'état"),
      largeur: '10rem',
      rendu: (etape) => (
        <span className="text-sm text-texte-secondaire">{etape.libelleCorpsEtat}</span>
      ),
    },
    {
      cle: 'statut',
      entete: tr('État'),
      largeur: '9rem',
      rendu: (etape) => (
        <StatusPill
          ton={TON_STATUT_ETAPE[etape.statut]}
          taille="sm"
          libelle={LIBELLE_STATUT_ETAPE[etape.statut]}
        />
      ),
    },
    {
      cle: 'prevue',
      entete: tr('Prévue le'),
      largeur: '8rem',
      rendu: (etape) => (etape.datePrevue ? formatDate(etape.datePrevue) : '—'),
    },
  ]

  const colonnesFiches: ColonneTable<FicheRouteAffectation>[] = [
    {
      cle: 'cycle',
      entete: tr('Cycle'),
      largeur: '9rem',
      rendu: (fiche) => LIBELLE_CYCLE[fiche.typeCycle],
    },
    {
      cle: 'debut',
      entete: tr('Début'),
      largeur: '8rem',
      rendu: (fiche) => formatDate(fiche.dateDebut),
    },
    {
      cle: 'etapes',
      entete: tr('Étapes'),
      rendu: (fiche) => (
        <span className="text-sm text-texte">
          {fiche.lignes.length === 0
            ? '—'
            : fiche.lignes
                .map((ligne) => `${ligne.etape.numeroLogement} · ${ligne.etape.libelleEtape}`)
                .join(', ')}
        </span>
      ),
    },
    {
      cle: 'statut',
      entete: tr('Statut'),
      alignement: 'centre',
      largeur: '7rem',
      rendu: (fiche) => (
        <StatusPill
          ton={TON_STATUT_FICHE[fiche.statut]}
          taille="sm"
          libelle={LIBELLE_STATUT_FICHE[fiche.statut]}
        />
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <Card
        titre={tr('Choisir un membre')}
        description={tr(
          'Affecter le travail se fait membre par membre (une fiche de route appartient à un technicien)',
        )}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField libelle={tr('Équipe')}>
            {(champ) => (
              <Select
                {...champ}
                value={equipeActive}
                onChange={(evenement) => {
                  setIdEquipe(evenement.target.value)
                  setIdMembre('')
                }}
              >
                {equipes.map((equipe) => (
                  <option key={equipe.id} value={equipe.id}>
                    {equipe.libelle}
                  </option>
                ))}
              </Select>
            )}
          </FormField>

          <FormField libelle={tr('Membre')}>
            {(champ) => (
              <Select
                {...champ}
                value={membreActif}
                onChange={(evenement) => setIdMembre(evenement.target.value)}
              >
                {membres.map((membre) => (
                  <option key={membre.idUtilisateur} value={membre.idUtilisateur}>
                    {membre.fonction ? `${membre.nom} — ${membre.fonction}` : membre.nom}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        </div>
      </Card>

      <Card
        titre={tr('Fiches de route du membre')}
        description={tr('Travail déjà confié à ce membre')}
      >
        <Table
          intitule={tr('Fiches de route du membre')}
          colonnes={colonnesFiches}
          lignes={fiches}
          cleLigne={(fiche) => fiche.idFiche}
          chargement={fichesEtat.statut === 'chargement' || fichesEtat.statut === 'attente'}
          messageVide={tr('Aucune fiche de route pour ce membre.')}
          lectureSeule
        />
      </Card>

      {peutAffecter ? (
        <Card
          titre={tr('Nouvelle affectation')}
          description={tr(
            'Choisissez un logement, cochez les étapes à confier ; elles rejoignent la fiche du cycle en cours',
          )}
        >
          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField libelle={tr('Logement')}>
              {(champ) => (
                <Select
                  {...champ}
                  value={logementActif}
                  onChange={(evenement) => {
                    setIdLogement(evenement.target.value)
                    setIdsEtapes([])
                  }}
                >
                  {logements.map((logement) => (
                    <option key={logement.idLogement} value={logement.idLogement}>
                      {`${logement.numero} — ${logement.libelleZone}`}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>

            <FormField libelle={tr('Date prévue (facultative)')}>
              {(champ) => (
                <Input
                  {...champ}
                  type="date"
                  value={datePrevue}
                  onChange={(evenement) => setDatePrevue(evenement.target.value)}
                />
              )}
            </FormField>
          </div>

          <Table
            key={`${logementActif}-${tour}`}
            intitule={tr('Étapes à affecter')}
            colonnes={colonnesEtapes}
            lignes={etapes}
            cleLigne={(etape) => etape.idEtape}
            chargement={etapesEtat.statut === 'chargement' || etapesEtat.statut === 'attente'}
            selectionnable
            onSelectionChanger={setIdsEtapes}
            parPage={10}
            messageVide={tr('Aucune étape à affecter dans ce logement.')}
          />

          <div className="mt-4 flex items-center justify-end gap-3">
            <span className="text-sm text-texte-secondaire">
              {tr('{0} étape(s) sélectionnée(s)', { 0: idsEtapes.length })}
            </span>
            <Button
              variante="primaire"
              icone={ClipboardText}
              onClick={affecter}
              disabled={idsEtapes.length === 0 || !membreActif}
              enChargement={enCours}
            >
              {tr('Affecter au membre')}
            </Button>
          </div>
        </Card>
      ) : (
        <Card titre={tr('Affectation')}>
          <p className="text-sm text-texte-secondaire">
            {tr(
              'Le responsable technique et le chef de chantier affectent les étapes. Vous consultez les affectations existantes.',
            )}
          </p>
        </Card>
      )}
    </div>
  )
}
