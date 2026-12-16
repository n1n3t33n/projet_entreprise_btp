/*
  Liste des articles d'un magasin, avec indicateurs, filtres et niveaux.

  Premier des cinq écrans : il compose le gabarit `PageListe` (en-tête,
  indicateurs, filtres, contenu) avec le tableau générique et la jauge de
  seuils. Le filtrage est calculé localement, en mémoire, à partir des lignes
  déjà chargées — le changement de filtre ne relance aucun appel réseau.
*/

import { useMemo } from 'react'
import { ArrowLineDown, ArrowLineUp, Package, Warning, WarningOctagon } from '@phosphor-icons/react'
import { useReglages } from '@/app/reglages-context'
import {
  Button,
  type ColonneTable,
  FilterPill,
  Input,
  KpiCard,
  Table,
  ThresholdGauge,
} from '@/components/ui'
import { PageListe } from '@/components/templates'
import type { NiveauSeuil } from '@/lib/seuils'
import { formatQuantite } from '@/lib/format'
import { LIBELLE_NIVEAU } from '@/features/stock/presentation/libelles'
import type { FiltreStock, LigneStock } from '@/features/stock/types'
import {
  NIVEAUX_SEUIL,
  REGROUPEMENTS_STOCK,
  articleCorrespond,
  lienStock,
  type RegroupementStock,
  type SelectionStock,
} from '@/features/stock/calculs/selection'
import { tr } from '@/i18n/tr'
import { VignettePhotoArticle } from '@/components/illustrations'

const ORDRE_NIVEAU: Record<NiveauSeuil, number> = { vide: 0, critique: 1, mini: 2, plein: 3 }

const LIBELLE_REGROUPEMENT: Record<RegroupementStock, string> = {
  'a-surveiller': tr('À surveiller'),
  'sous-critique': tr('Sous le seuil critique'),
  negatifs: tr('Stocks négatifs'),
}

export type ListeArticlesStockProps = {
  lignes: LigneStock[]
  chargement: boolean
  magasinLibelle: string
  chantierLibelle: string
  filtre: FiltreStock
  onFiltre: (filtre: FiltreStock) => void
  lectureSeule: boolean
  peutSaisir: boolean
  onNouvelleEntree: () => void
  onNouvelleSortie: () => void
  onVoirFiche: (ligne: LigneStock) => void
}

function sansAccents(valeur: string): string {
  return valeur.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function ListeArticlesStock({
  lignes,
  chargement,
  magasinLibelle,
  chantierLibelle,
  filtre,
  onFiltre,
  lectureSeule,
  peutSaisir,
  onNouvelleEntree,
  onNouvelleSortie,
  onVoirFiche,
}: ListeArticlesStockProps) {
  const { lignesParPage } = useReglages()
  const famillesDisponibles = useMemo(() => {
    const parCode = new Map<string, string>()
    for (const ligne of lignes) {
      parCode.set(ligne.codeFamille, ligne.libelleFamille)
    }
    return [...parCode.entries()]
      .map(([code, libelle]) => ({ code, libelle }))
      .sort((a, b) => a.libelle.localeCompare(b.libelle, 'fr'))
  }, [lignes])

  const lignesFiltrees = useMemo(() => {
    const recherche = sansAccents(filtre.recherche.trim())
    return lignes.filter((ligne) => {
      if (!articleCorrespond(ligne, filtre.niveau)) {
        return false
      }
      if (filtre.codeFamille !== 'toutes' && ligne.codeFamille !== filtre.codeFamille) {
        return false
      }
      if (recherche.length > 0) {
        const cible = sansAccents(`${ligne.code} ${ligne.designation}`)
        if (!cible.includes(recherche)) {
          return false
        }
      }
      return true
    })
  }, [lignes, filtre])

  const indicateurs = useMemo(() => {
    // Mêmes règles que les filtres auxquels chaque indicateur mène.
    const compter = (selection: SelectionStock) =>
      lignes.filter((ligne) => articleCorrespond(ligne, selection)).length
    return {
      total: lignes.length,
      aSurveiller: compter('a-surveiller'),
      ruptures: compter('vide'),
      anomalies: compter('negatifs'),
    }
  }, [lignes])

  const colonnes: ColonneTable<LigneStock>[] = [
    {
      cle: 'code',
      entete: tr('Code'),
      largeur: '7rem',
      rendu: (ligne) => <span className="font-medium text-marine">{ligne.code}</span>,
      triable: true,
      valeurTri: (ligne) => ligne.code,
    },
    {
      cle: 'designation',
      entete: tr('Désignation'),
      rendu: (ligne) => (
        <span className="flex items-center gap-3">
          <VignettePhotoArticle
            idArticle={ligne.idArticle}
            photoMaj={ligne.photoMaj}
            codeFamille={ligne.codeFamille}
            designation={ligne.designation}
          />
          <span className="min-w-0">{ligne.designation}</span>
        </span>
      ),
      triable: true,
      valeurTri: (ligne) => ligne.designation,
    },
    {
      cle: 'famille',
      entete: tr('Famille'),
      rendu: (ligne) => ligne.libelleFamille,
      triable: true,
      valeurTri: (ligne) => ligne.libelleFamille,
    },
    {
      cle: 'niveau',
      entete: tr('Niveau'),
      largeur: '15rem',
      rendu: (ligne) => (
        <ThresholdGauge
          taille="sm"
          valeur={ligne.quantite}
          seuilMini={ligne.seuilMini}
          seuilConfort={ligne.seuilConfort}
          niveau={ligne.niveau}
          unite={ligne.uniteLibelle}
          afficherValeurs={false}
        />
      ),
      triable: true,
      valeurTri: (ligne) => ORDRE_NIVEAU[ligne.niveau],
    },
    {
      cle: 'quantite',
      entete: tr('Quantité'),
      alignement: 'droite',
      largeur: '9rem',
      rendu: (ligne) => formatQuantite(ligne.quantite, ligne.uniteLibelle),
      triable: true,
      valeurTri: (ligne) => ligne.quantite,
    },
    {
      cle: 'action',
      entete: '',
      alignement: 'droite',
      largeur: '6rem',
      rendu: (ligne) => (
        <Button variante="discret" taille="sm" onClick={() => onVoirFiche(ligne)}>
          {tr('Voir')}
        </Button>
      ),
    },
  ]

  return (
    <PageListe
      titre={tr('Stock du magasin')}
      description={`${magasinLibelle} · ${chantierLibelle}`}
      lectureSeule={lectureSeule}
      actions={
        peutSaisir ? (
          <>
            <Button variante="secondaire" icone={ArrowLineDown} onClick={onNouvelleEntree}>
              {tr('Nouvelle entrée')}
            </Button>
            <Button variante="primaire" icone={ArrowLineUp} onClick={onNouvelleSortie}>
              {tr('Nouvelle sortie')}
            </Button>
          </>
        ) : undefined
      }
      indicateurs={
        <>
          <KpiCard
            libelle={tr('Références suivies')}
            valeur={indicateurs.total}
            icone={Package}
            accent="marine"
            lien={lienStock('tous')}
            libelleLien={tr('Tous les articles')}
          />
          <KpiCard
            libelle={tr('À surveiller')}
            valeur={indicateurs.aSurveiller}
            icone={Warning}
            accent="or"
            lien={lienStock('a-surveiller')}
            libelleLien={tr('Articles concernés')}
          />
          <KpiCard
            libelle={tr('En rupture')}
            valeur={indicateurs.ruptures}
            icone={WarningOctagon}
            accent="danger"
            lien={lienStock('vide')}
            libelleLien={tr('Articles concernés')}
          />
          <KpiCard
            libelle={tr('Anomalies de stock')}
            valeur={indicateurs.anomalies}
            icone={WarningOctagon}
            accent="danger"
            lien={lienStock('negatifs')}
            libelleLien={tr('Articles concernés')}
          />
        </>
      }
      filtres={
        <>
          <Input
            type="search"
            aria-label={tr('Rechercher un article')}
            placeholder={tr('Rechercher un code ou une désignation…')}
            value={filtre.recherche}
            onChange={(evenement) => onFiltre({ ...filtre, recherche: evenement.target.value })}
            className="max-w-xs"
          />

          <select
            aria-label={tr('Filtrer par famille')}
            value={filtre.codeFamille}
            onChange={(evenement) =>
              onFiltre({
                ...filtre,
                codeFamille: evenement.target.value as FiltreStock['codeFamille'],
              })
            }
            className="h-10 rounded-controle border border-bordure bg-surface px-3 text-sm text-texte focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle"
          >
            <option value="toutes">{tr('Toutes les familles')}</option>
            {famillesDisponibles.map((famille) => (
              <option key={famille.code} value={famille.code}>
                {famille.libelle}
              </option>
            ))}
          </select>

          <span className="mx-1 h-6 w-px bg-bordure" aria-hidden />

          <FilterPill
            libelle={tr('Tous les niveaux')}
            actif={filtre.niveau === 'tous'}
            onBasculer={() => onFiltre({ ...filtre, niveau: 'tous' })}
          />
          {NIVEAUX_SEUIL.map((niveau) => (
            <FilterPill
              key={niveau}
              libelle={LIBELLE_NIVEAU[niveau]}
              actif={filtre.niveau === niveau}
              onBasculer={() => onFiltre({ ...filtre, niveau })}
            />
          ))}
          <span className="mx-1 h-6 w-px bg-bordure" aria-hidden />
          {REGROUPEMENTS_STOCK.map((regroupement) => (
            <FilterPill
              key={regroupement}
              libelle={LIBELLE_REGROUPEMENT[regroupement]}
              actif={filtre.niveau === regroupement}
              onBasculer={() => onFiltre({ ...filtre, niveau: regroupement })}
            />
          ))}
        </>
      }
    >
      <Table
        intitule={tr('Articles en stock — {0}', { 0: magasinLibelle })}
        colonnes={colonnes}
        lignes={lignesFiltrees}
        cleLigne={(ligne) => ligne.idArticle}
        chargement={chargement}
        triInitial={{ cle: 'niveau', sens: 'asc' }}
        parPage={lignesParPage}
        hauteurMax="40rem"
        messageVide={tr('Aucun article ne correspond aux filtres.')}
      />
    </PageListe>
  )
}
