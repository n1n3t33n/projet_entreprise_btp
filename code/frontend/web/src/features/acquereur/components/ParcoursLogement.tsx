/*
  Parcours du logement, vu par l'acquéreur (EF-ACQ-01).

  Deux lectures complémentaires du même avancement :
  - l'anneau dit « combien » : la part des étapes validées, annoncées,
    bloquées ou encore à venir ;
  - la frise dit « où » : les étapes dans l'ordre de la gamme, avec l'étape
    en cours de route mise en évidence et nommée en clair.

  Vocabulaire acquéreur : une étape « terminée déclarée » est dite
  « annoncée » (déjà le cas dans la jauge de la page).
*/

import { Path } from '@phosphor-icons/react'
import { CarteGraphique, GraphiqueAnneau } from '@/components/graphiques'
import { FriseEtapes, LegendeFrise } from '@/features/avancement/components/FriseEtapes'
import { LIBELLE_STATUT_ETAPE } from '@/features/avancement/presentation/libelles'
import type { StatutEtape } from '@/features/avancement/types/enums'
import type { AvancementLogement } from '@/features/acquereur/types/domaine'
import { rangEtapeCourante } from '@/features/pilotage/calculs/priorites'
import {
  repartitionStatuts,
  totalParts,
  type GroupeEtapes,
} from '@/features/pilotage/calculs/repartitions'
import { APPARENCE_GROUPE_ETAPES } from '@/features/pilotage/presentation/graphiques'
import { formatPourcentage } from '@/lib/format'
import { tr } from '@/i18n/tr'

const LIBELLES_ACQUEREUR: Record<StatutEtape, string> = {
  ...LIBELLE_STATUT_ETAPE,
  terminee_declaree: tr('Annoncée'),
}

const LIBELLE_GROUPE_ACQUEREUR: Record<GroupeEtapes, string> = {
  validees: APPARENCE_GROUPE_ETAPES.validees.libelle,
  aControler: tr('Annoncées, en vérification'),
  bloquees: APPARENCE_GROUPE_ETAPES.bloquees.libelle,
  restantes: tr('À venir ou en cours'),
}

export function ParcoursLogement({ logement }: { logement: AvancementLogement }) {
  const statuts = logement.etapes.map((etape) => etape.statut)
  const parts = repartitionStatuts(statuts)
  const courante = rangEtapeCourante(statuts)
  const etapeCourante = courante >= 0 ? logement.etapes[courante] : undefined
  const legende = parts.map((part) => ({
    cle: part.cle,
    libelle: LIBELLE_GROUPE_ACQUEREUR[part.cle],
    couleur: APPARENCE_GROUPE_ETAPES[part.cle].couleur,
    valeur: String(part.valeur),
    nombre: part.valeur,
  }))

  return (
    <CarteGraphique
      titre={tr('Parcours de votre logement')}
      description={tr('Les étapes de construction, de la première à la remise des clés.')}
      icone={Path}
      legende={legende}
      tableau={{
        entetes: [tr('État'), tr('Étapes')],
        lignes: legende.map((element) => [element.libelle, element.nombre]),
      }}
    >
      <div className="grid items-center gap-6 md:grid-cols-[14rem_1fr]">
        <GraphiqueAnneau
          parts={legende}
          valeurCentre={formatPourcentage(logement.pourcentageValide)}
          libelleCentre={tr('validé ({0} étapes)', { 0: totalParts(parts) })}
          hauteur={200}
        />
        <div className="flex min-w-0 flex-col gap-4">
          <p className="text-sm text-texte-secondaire">
            {etapeCourante ? (
              <>
                {tr('Étape en cours de route :')}{' '}
                <span className="font-semibold text-texte">{etapeCourante.libelleEtape}</span>
                {' · '}
                {LIBELLES_ACQUEREUR[etapeCourante.statut]}
              </>
            ) : (
              tr('Toutes les étapes de votre logement sont validées.')
            )}
          </p>
          <FriseEtapes
            etapes={logement.etapes.map((etape) => ({
              id: etape.idEtape,
              libelle: etape.libelleEtape,
              statut: etape.statut,
            }))}
            rangCourant={courante}
            intitule={tr('Étapes de votre logement')}
            libelles={LIBELLES_ACQUEREUR}
            hauteur="large"
          />
          <LegendeFrise libelles={LIBELLES_ACQUEREUR} />
        </div>
      </div>
    </CarteGraphique>
  )
}
