/*
  Catalogue d'articles — consultation et édition (EF-REF-03).

  Charge les articles enrichis, les catégories et les unités, puis compose le
  gabarit `PageListe` (indicateurs, filtres, tableau). Le filtrage est calculé
  en mémoire sur les lignes déjà chargées ; la création et la modification
  passent par le formulaire en modale, qui déclenche un rechargement.
*/

import { useMemo, useState } from 'react'
import { Cube, Package, PencilSimple, Plus, Stack } from '@phosphor-icons/react'
import { useReglages } from '@/app/reglages-context'
import {
  Button,
  Card,
  type ColonneTable,
  EtatErreur,
  FilterPill,
  Input,
  KpiCard,
  StatusPill,
  Table,
} from '@/components/ui'
import { PageListe } from '@/components/templates'
import { listerArticles, listerCategories, listerUnites } from '@/features/referentiels/api'
import { FormulaireArticle } from '@/features/referentiels/pages/FormulaireArticle'
import { useRequete } from '@/lib/hooks/useRequete'
import {
  libelleOrigine,
  libelleTypeUnite,
  tonActif,
} from '@/features/referentiels/presentation/libelles'
import type { ArticleVue } from '@/features/referentiels/types'
import { tr } from '@/i18n/tr'
import { VignettePhotoArticle } from '@/components/illustrations'

type FiltreActif = 'tous' | 'actifs' | 'inactifs'

export type CatalogueArticlesProps = {
  peutEditer: boolean
}

function sansAccents(valeur: string): string {
  return valeur.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function CatalogueArticles({ peutEditer }: CatalogueArticlesProps) {
  const { lignesParPage } = useReglages()
  const articlesEtat = useRequete(listerArticles, [])
  const categoriesEtat = useRequete(listerCategories, [])
  const unitesEtat = useRequete(listerUnites, [])

  const [recherche, setRecherche] = useState('')
  const [codeCategorie, setCodeCategorie] = useState('toutes')
  const [filtreActif, setFiltreActif] = useState<FiltreActif>('tous')

  const [modaleOuverte, setModaleOuverte] = useState(false)
  const [articleEdite, setArticleEdite] = useState<ArticleVue | null>(null)

  const articles = useMemo(() => articlesEtat.donnees ?? [], [articlesEtat.donnees])
  const categories = useMemo(() => categoriesEtat.donnees ?? [], [categoriesEtat.donnees])
  const unites = useMemo(() => unitesEtat.donnees ?? [], [unitesEtat.donnees])

  const lignesFiltrees = useMemo(() => {
    const terme = sansAccents(recherche.trim())
    return articles.filter((article) => {
      if (codeCategorie !== 'toutes' && article.codeCategorie !== codeCategorie) {
        return false
      }
      if (filtreActif === 'actifs' && !article.actif) {
        return false
      }
      if (filtreActif === 'inactifs' && article.actif) {
        return false
      }
      if (terme.length > 0) {
        const cible = sansAccents(`${article.code} ${article.designation}`)
        if (!cible.includes(terme)) {
          return false
        }
      }
      return true
    })
  }, [articles, recherche, codeCategorie, filtreActif])

  const indicateurs = useMemo(() => {
    const actifs = articles.filter((article) => article.actif).length
    return { total: articles.length, actifs, inactifs: articles.length - actifs }
  }, [articles])

  function ouvrirCreation() {
    setArticleEdite(null)
    setModaleOuverte(true)
  }

  function ouvrirModification(article: ArticleVue) {
    setArticleEdite(article)
    setModaleOuverte(true)
  }

  const colonnes: ColonneTable<ArticleVue>[] = [
    {
      cle: 'code',
      entete: tr('Code'),
      largeur: '8rem',
      rendu: (article) => <span className="font-medium text-marine">{article.code}</span>,
      triable: true,
      valeurTri: (article) => article.code,
    },
    {
      cle: 'designation',
      entete: tr('Désignation'),
      rendu: (article) => (
        <span className="flex items-center gap-3">
          <VignettePhotoArticle
            idArticle={article.id}
            photoMaj={article.photoMaj}
            codeFamille={article.codeCategorie}
            designation={article.designation}
          />
          <span className="min-w-0">{article.designation}</span>
        </span>
      ),
      triable: true,
      valeurTri: (article) => article.designation,
    },
    {
      cle: 'categorie',
      entete: tr('Catégorie'),
      rendu: (article) => article.libelleCategorie,
      triable: true,
      valeurTri: (article) => article.libelleCategorie,
    },
    {
      cle: 'unite',
      entete: tr('Unité'),
      largeur: '8rem',
      rendu: (article) => article.libelleUnite,
    },
    {
      cle: 'origine',
      entete: tr('Origine'),
      largeur: '10rem',
      rendu: (article) => libelleOrigine(article.origine),
      triable: true,
      valeurTri: (article) => libelleOrigine(article.origine),
    },
    {
      cle: 'actif',
      entete: tr('Statut'),
      alignement: 'centre',
      largeur: '7rem',
      rendu: (article) => (
        <StatusPill
          ton={tonActif(article.actif)}
          libelle={article.actif ? tr('Actif') : tr('Inactif')}
        />
      ),
      triable: true,
      valeurTri: (article) => (article.actif ? 1 : 0),
    },
  ]

  if (peutEditer) {
    colonnes.push({
      cle: 'action',
      entete: '',
      alignement: 'droite',
      largeur: '7rem',
      rendu: (article) => (
        <Button
          variante="discret"
          taille="sm"
          icone={PencilSimple}
          onClick={() => ouvrirModification(article)}
        >
          {tr('Modifier')}
        </Button>
      ),
    })
  }

  // Le catalogue a besoin des trois listes : la première en échec est montrée,
  // et « Réessayer » relance celle-là.
  const enEchec = [articlesEtat, categoriesEtat, unitesEtat].find(
    (etat) => etat.statut === 'erreur',
  )

  if (enEchec?.statut === 'erreur') {
    return (
      <Card>
        <EtatErreur message={enEchec.erreur} onReessayer={enEchec.recharger} compact />
      </Card>
    )
  }

  const chargement = articlesEtat.statut === 'chargement' || articlesEtat.statut === 'attente'

  return (
    <>
      <PageListe
        titre={tr("Catalogue d'articles")}
        description={tr('Référentiel des articles consommés sur les chantiers')}
        lectureSeule={!peutEditer}
        actions={
          peutEditer ? (
            <Button variante="primaire" icone={Plus} onClick={ouvrirCreation}>
              {tr('Nouvel article')}
            </Button>
          ) : undefined
        }
        indicateurs={
          <>
            <KpiCard
              libelle={tr('Articles')}
              valeur={indicateurs.total}
              icone={Package}
              accent="marine"
            />
            <KpiCard
              libelle={tr('Actifs')}
              valeur={indicateurs.actifs}
              icone={Cube}
              accent="succes"
            />
            <KpiCard
              libelle={tr('Catégories')}
              valeur={categories.length}
              icone={Stack}
              accent="sarcelle"
            />
          </>
        }
        filtres={
          <>
            <Input
              type="search"
              aria-label={tr('Rechercher un article')}
              placeholder={tr('Rechercher un code ou une désignation…')}
              value={recherche}
              onChange={(evenement) => setRecherche(evenement.target.value)}
              className="max-w-xs"
            />

            <select
              aria-label={tr('Filtrer par catégorie')}
              value={codeCategorie}
              onChange={(evenement) => setCodeCategorie(evenement.target.value)}
              className="h-10 rounded-controle border border-bordure bg-surface px-3 text-sm text-texte focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle"
            >
              <option value="toutes">{tr('Toutes les catégories')}</option>
              {categories.map((categorie) => (
                <option key={categorie.code} value={categorie.code}>
                  {categorie.libelle}
                </option>
              ))}
            </select>

            <span className="mx-1 h-6 w-px bg-bordure" aria-hidden />

            <FilterPill
              libelle={tr('Tous')}
              actif={filtreActif === 'tous'}
              onBasculer={() => setFiltreActif('tous')}
            />
            <FilterPill
              libelle={tr('Actifs')}
              actif={filtreActif === 'actifs'}
              onBasculer={() => setFiltreActif('actifs')}
            />
            <FilterPill
              libelle={tr('Inactifs')}
              actif={filtreActif === 'inactifs'}
              onBasculer={() => setFiltreActif('inactifs')}
            />
          </>
        }
      >
        <Table
          intitule={tr('Articles du catalogue')}
          colonnes={colonnes}
          lignes={lignesFiltrees}
          cleLigne={(article) => article.id}
          chargement={chargement}
          triInitial={{ cle: 'code', sens: 'asc' }}
          parPage={lignesParPage}
          hauteurMax="40rem"
          messageVide={tr('Aucun article ne correspond aux filtres.')}
        />

        {/* Référentiels secondaires affichés en lecture : leur édition relève
            dtr('EF-REF-04 (unités) et d')une gestion des catégories, prévues dans
            une étape ultérieure. */}
        <Card titre="Unités de mesure" icone={Cube} className="mt-6">
          <ul className="flex flex-wrap gap-2">
            {unites.map((unite) => (
              <li
                key={unite.code}
                className="rounded-controle border border-bordure bg-fond px-3 py-1.5 text-sm text-texte"
              >
                {unite.libelle}{' '}
                <span className="text-texte-secondaire">· {libelleTypeUnite(unite.typeUnite)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </PageListe>

      {peutEditer && (
        <FormulaireArticle
          ouvert={modaleOuverte}
          onFermer={() => setModaleOuverte(false)}
          article={articleEdite}
          categories={categories}
          unites={unites}
          onEnregistre={() => articlesEtat.recharger()}
        />
      )}
    </>
  )
}
