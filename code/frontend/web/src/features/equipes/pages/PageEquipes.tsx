/*
  Écran /equipes : équipes, membres et affectation du travail (EF-REF-06).
  Charte § 9.2, écran 15.

  Deux onglets :
  - Équipes et membres — les équipes du chantier et leurs membres (MPD-1
    `equipe` / `membre_equipe` : code, libellé, chef d'équipe, dates). Lecture.
  - Affectation — affecter des étapes à un membre au moyen d'une fiche de route
    (MPD-5 `fiche_route` + `ligne_fiche_route`). C'est le seul rattachement du
    travail à une personne que le modèle permet : une fiche appartient à UN
    utilisateur. Réservé au responsable technique (tableau des profils).

  La gestion des équipes et des membres est présentée en lecture dans cet écran :
  la création et ltr('édition d')équipes et de membres (CRUD complet d'EF-REF-06) ne
  sont pas encore outillées côté API dans le périmètre de ltr('étape ; l')écran
  affiche ltr('état et prépare l')affectation, qui est la fonction attendue ici.
*/

import { useMemo, useState } from 'react'
import { UsersThree } from '@phosphor-icons/react'
import {
  Card,
  EtatErreur,
  FilterPill,
  StatusPill,
  Table,
  Tabs,
  type ColonneTable,
} from '@/components/ui'
import { EnTetePage } from '@/components/templates'
import { listerEquipes, listerMembres } from '@/features/equipes/api'
import { useCapacitesEquipes } from '@/features/equipes/hooks/useCapacitesEquipes'
import { AffectationPanneau } from '@/features/equipes/pages/AffectationPanneau'
import { formatDate } from '@/lib/format'
import { useRequete } from '@/lib/hooks/useRequete'
import type { Equipe, MembreEquipe } from '@/features/equipes/types/domaine'
import { tr } from '@/i18n/tr'

function MembresEquipe() {
  const equipesEtat = useRequete(listerEquipes, [])
  const equipes = useMemo(() => equipesEtat.donnees ?? [], [equipesEtat.donnees])
  const [idEquipe, setIdEquipe] = useState<string | null>(null)

  // Sélection par défaut : la première équipe dès que la liste arrive.
  const equipeActive = idEquipe ?? equipes[0]?.id ?? null

  const membresEtat = useRequete(
    () => (equipeActive ? listerMembres(equipeActive) : Promise.resolve<MembreEquipe[]>([])),
    [equipeActive],
  )
  const membres = useMemo(() => membresEtat.donnees ?? [], [membresEtat.donnees])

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
      entete: "Jusqu'au",
      largeur: '8rem',
      rendu: (membre) => formatDate(membre.dateFin),
    },
  ]

  if (equipesEtat.statut === 'erreur') {
    return (
      <Card titre={tr('Équipes indisponibles')}>
        <EtatErreur message={equipesEtat.erreur} onReessayer={equipesEtat.recharger} compact />
      </Card>
    )
  }

  return (
    <Card
      titre={tr('Équipes et membres')}
      description={tr("Équipes du chantier et composition (MPD-1 : équipe, membre d'équipe)")}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {equipes.map((equipe: Equipe) => (
          <FilterPill
            key={equipe.id}
            libelle={equipe.libelle}
            valeur={equipe.code}
            actif={equipe.id === equipeActive}
            onBasculer={() => setIdEquipe(equipe.id)}
          />
        ))}
      </div>

      <Table
        intitule={tr("Membres de l'équipe sélectionnée")}
        colonnes={colonnes}
        lignes={membres}
        cleLigne={(membre) => membre.idUtilisateur}
        chargement={membresEtat.statut === 'chargement' || membresEtat.statut === 'attente'}
        triInitial={{ cle: 'role', sens: 'asc' }}
        parPage={10}
        messageVide={tr('Aucun membre dans cette équipe.')}
        lectureSeule
      />
    </Card>
  )
}

export function PageEquipes() {
  const capacites = useCapacitesEquipes()
  const [onglet, setOnglet] = useState('membres')

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <EnTetePage
        titre={tr('Équipes et affectation')}
        description={tr('Composition des équipes et affectation des étapes par fiche de route')}
        niveauTitre={2}
      />

      <Tabs
        intitule={tr('Équipes')}
        actif={onglet}
        onChanger={setOnglet}
        onglets={[
          { id: 'membres', libelle: tr('Équipes et membres'), icone: UsersThree },
          { id: 'affectation', libelle: tr('Affectation') },
        ]}
      >
        {onglet === 'membres' && <MembresEquipe />}
        {onglet === 'affectation' && <AffectationPanneau peutAffecter={capacites.peutAffecter} />}
      </Tabs>
    </div>
  )
}
