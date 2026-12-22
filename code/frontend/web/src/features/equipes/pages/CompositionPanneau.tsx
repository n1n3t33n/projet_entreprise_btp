/*
  Onglet « Équipes et membres » (EF-REF-06 ; MPD-1 `equipe`, `membre_equipe`).

  Tout compte qui consulte voit les équipes et leurs membres, historique
  compris. Qui compose (administrateur, chef de chantier : `peutComposer`)
  crée ou modifie une équipe, ajoute une personne, nomme le chef d'équipe et
  retire quelqu'un : l'appartenance est alors close par une date de fin,
  jamais effacée (le chef d'équipe déclare pour ses équipiers, RG-A9).
*/

import { useMemo, useState } from 'react'
import { PencilSimple, Plus, UserMinus, UserPlus } from '@phosphor-icons/react'
import { useReglages } from '@/app/reglages-context'
import {
  Button,
  Card,
  EtatErreur,
  FilterPill,
  FormField,
  Select,
  StatusPill,
  Table,
  useToast,
  type ColonneTable,
} from '@/components/ui'
import {
  ajouterMembre,
  listerCandidats,
  listerEquipes,
  listerMembres,
  modifierMembre,
} from '@/features/equipes/api'
import { candidatsDisponibles, dateFinRetrait, jourLocal } from '@/features/equipes/calculs/equipes'
import { FormulaireEquipe } from '@/features/equipes/pages/FormulaireEquipe'
import type { CandidatEquipe, Equipe, MembreEquipe } from '@/features/equipes/types/domaine'
import { messageErreurApi } from '@/lib/api/erreurs'
import { formatDate } from '@/lib/format'
import { useRequete } from '@/lib/hooks/useRequete'
import { tr } from '@/i18n/tr'

export type CompositionPanneauProps = {
  peutComposer: boolean
}

const AUCUN_CANDIDAT = (): Promise<CandidatEquipe[]> => Promise.resolve([])

export function CompositionPanneau({ peutComposer }: CompositionPanneauProps) {
  const { lignesParPage } = useReglages()
  const { afficherToast } = useToast()
  const equipesEtat = useRequete(listerEquipes, [])
  const equipes = useMemo(() => equipesEtat.donnees ?? [], [equipesEtat.donnees])
  const [idEquipe, setIdEquipe] = useState<string | null>(null)
  const equipeActive = equipes.find((equipe) => equipe.id === idEquipe) ?? equipes[0] ?? null

  const membresEtat = useRequete(
    () => (equipeActive ? listerMembres(equipeActive.id) : Promise.resolve<MembreEquipe[]>([])),
    [equipeActive?.id],
  )
  const membres = useMemo(() => membresEtat.donnees ?? [], [membresEtat.donnees])
  const candidatsEtat = useRequete(peutComposer ? listerCandidats : AUCUN_CANDIDAT, [peutComposer])
  const candidats = useMemo(
    () => candidatsDisponibles(candidatsEtat.donnees ?? [], membres),
    [candidatsEtat.donnees, membres],
  )

  // `undefined` : fenêtre fermée ; `null` : création ; une équipe : modification.
  const [formulaire, setFormulaire] = useState<Equipe | null | undefined>(undefined)
  const [idCandidat, setIdCandidat] = useState('')
  const [estChef, setEstChef] = useState(false)
  const [enCours, setEnCours] = useState(false)

  async function agir(action: () => Promise<unknown>, reussite: string) {
    setEnCours(true)
    try {
      await action()
      afficherToast({ ton: 'succes', titre: reussite })
      membresEtat.recharger()
      equipesEtat.recharger()
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr("La modification n'a pas été enregistrée"),
        message: messageErreurApi(erreur),
      })
    } finally {
      setEnCours(false)
    }
  }

  function ajouter() {
    if (!equipeActive || !idCandidat) {
      return
    }
    void agir(async () => {
      await ajouterMembre(equipeActive.id, { idUtilisateur: idCandidat, estChefEquipe: estChef })
      setIdCandidat('')
      setEstChef(false)
    }, tr('Membre ajouté'))
  }

  function basculerChef(membre: MembreEquipe) {
    void agir(
      () =>
        modifierMembre(membre.idEquipe, membre.idUtilisateur, {
          estChefEquipe: !membre.estChefEquipe,
          dateFin: membre.dateFin,
        }),
      membre.estChefEquipe ? tr("Rôle de chef d'équipe retiré") : tr("Chef d'équipe nommé"),
    )
  }

  function retirer(membre: MembreEquipe) {
    void agir(
      () =>
        modifierMembre(membre.idEquipe, membre.idUtilisateur, {
          estChefEquipe: false,
          dateFin: dateFinRetrait(membre.dateDebut, jourLocal()),
        }),
      tr("Membre retiré de l'équipe"),
    )
  }

  const colonnes: ColonneTable<MembreEquipe>[] = [
    {
      cle: 'nom',
      entete: tr('Membre'),
      rendu: (membre) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-marine">{membre.nom}</p>
          <p className="truncate text-xs text-texte-secondaire">{membre.fonction}</p>
        </div>
      ),
      triable: true,
      valeurTri: (membre) => membre.nom,
    },
    {
      cle: 'role',
      entete: tr("Rôle dans l'équipe"),
      largeur: '11rem',
      rendu: (membre) =>
        membre.estChefEquipe ? (
          <StatusPill ton="information" taille="sm" libelle={tr("Chef d'équipe")} />
        ) : (
          <span className="text-sm text-texte-secondaire">{tr('Membre')}</span>
        ),
      triable: true,
      valeurTri: (membre) => (membre.estChefEquipe ? 0 : 1),
    },
    {
      cle: 'debut',
      entete: tr('Depuis le'),
      largeur: '8rem',
      rendu: (membre) => formatDate(membre.dateDebut),
      triable: true,
      valeurTri: (membre) => membre.dateDebut,
    },
    {
      cle: 'fin',
      entete: tr("Jusqu'au"),
      largeur: '8rem',
      rendu: (membre) => (membre.dateFin ? formatDate(membre.dateFin) : '—'),
    },
    {
      cle: 'etat',
      entete: tr('État'),
      largeur: '7rem',
      rendu: (membre) => {
        // La date de fin compte encore (inclusive) : retirée aujourd'hui, une
        // personne arrivée le jour même reste membre jusqu'au soir.
        if (membre.enCours && membre.dateFin) {
          return <StatusPill ton="alerte" taille="sm" libelle={tr('Fin prévue')} />
        }
        return (
          <StatusPill
            ton={membre.enCours ? 'succes' : 'neutre'}
            taille="sm"
            libelle={membre.enCours ? tr('En cours') : tr('Terminée')}
          />
        )
      },
      triable: true,
      valeurTri: (membre) => (membre.enCours ? 0 : 1),
    },
    ...(peutComposer
      ? [
          {
            cle: 'actions',
            entete: tr('Actions'),
            largeur: '15rem',
            rendu: (membre: MembreEquipe) =>
              membre.enCours && membre.dateFin === null ? (
                <div className="flex flex-wrap gap-2">
                  <Button taille="sm" disabled={enCours} onClick={() => basculerChef(membre)}>
                    {membre.estChefEquipe ? tr('Retirer chef') : tr('Nommer chef')}
                  </Button>
                  <Button
                    taille="sm"
                    variante="danger"
                    icone={UserMinus}
                    disabled={enCours}
                    onClick={() => retirer(membre)}
                  >
                    {tr('Retirer')}
                  </Button>
                </div>
              ) : null,
          },
        ]
      : []),
  ]

  if (equipesEtat.statut === 'erreur') {
    return (
      <Card titre={tr('Équipes indisponibles')}>
        <EtatErreur message={equipesEtat.erreur} onReessayer={equipesEtat.recharger} compact />
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Card
        titre={tr('Équipes et membres')}
        description={tr('Choisissez une équipe pour voir sa composition et son historique')}
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {equipes.map((equipe) => (
            <FilterPill
              key={equipe.id}
              libelle={equipe.actif ? equipe.libelle : `${equipe.libelle} (${tr('désactivée')})`}
              valeur={String(equipe.nombreMembres)}
              actif={equipe.id === equipeActive?.id}
              onBasculer={() => setIdEquipe(equipe.id)}
            />
          ))}
          {peutComposer && (
            <div className="ml-auto flex gap-2">
              {equipeActive && (
                <Button
                  taille="sm"
                  icone={PencilSimple}
                  onClick={() => setFormulaire(equipeActive)}
                >
                  {tr("Modifier l'équipe")}
                </Button>
              )}
              <Button
                taille="sm"
                variante="primaire"
                icone={Plus}
                onClick={() => setFormulaire(null)}
              >
                {tr('Nouvelle équipe')}
              </Button>
            </div>
          )}
        </div>

        <Table
          intitule={tr("Membres de l'équipe sélectionnée")}
          colonnes={colonnes}
          lignes={membres}
          cleLigne={(membre) => membre.idUtilisateur}
          chargement={membresEtat.statut === 'chargement' || membresEtat.statut === 'attente'}
          triInitial={{ cle: 'etat', sens: 'asc' }}
          parPage={lignesParPage}
          messageVide={tr('Aucun membre dans cette équipe.')}
          lectureSeule
        />
      </Card>

      {peutComposer && equipeActive && (
        <Card
          titre={tr('Ajouter un membre')}
          description={
            equipeActive.actif
              ? tr('Toute personne du chantier peut rejoindre l’équipe, sauf un acquéreur')
              : tr('Réactivez cette équipe pour y ajouter un membre')
          }
        >
          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[1fr_auto_auto]">
            <FormField libelle={tr('Personne')}>
              {(champ) => (
                <Select
                  {...champ}
                  value={idCandidat}
                  disabled={!equipeActive.actif}
                  onChange={(evenement) => setIdCandidat(evenement.target.value)}
                >
                  <option value="">{tr('Choisir une personne')}</option>
                  {candidats.map((candidat) => (
                    <option key={candidat.idUtilisateur} value={candidat.idUtilisateur}>
                      {candidat.fonction ? `${candidat.nom} — ${candidat.fonction}` : candidat.nom}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            <label className="flex items-center gap-2 pb-2 text-sm text-texte">
              <input
                type="checkbox"
                checked={estChef}
                disabled={!equipeActive.actif}
                onChange={(evenement) => setEstChef(evenement.target.checked)}
                className="h-4 w-4 accent-sarcelle"
              />
              {tr("Chef d'équipe")}
            </label>
            <Button
              variante="primaire"
              icone={UserPlus}
              onClick={ajouter}
              disabled={!idCandidat || !equipeActive.actif}
              enChargement={enCours}
            >
              {tr('Ajouter')}
            </Button>
          </div>
        </Card>
      )}

      {formulaire !== undefined && (
        <FormulaireEquipe
          key={formulaire?.id ?? 'nouvelle'}
          equipe={formulaire}
          ouvert
          onFermer={() => setFormulaire(undefined)}
          onEnregistree={(equipe) => {
            setFormulaire(undefined)
            setIdEquipe(equipe.id)
            equipesEtat.recharger()
          }}
        />
      )}
    </div>
  )
}
