/*
  Saisie d'une sortie de stock vers un logement (EF-STK-01).

  Formulaire contrôlé. Il refuse une quantité supérieure au stock disponible —
  contrôle de confort côté interface, en attendant la contrainte serveur
  (inscrite au backlog backend). Un stock peut rester négatif par dérive de
  données (anomalie signalée), mais l'interface n'en crée jamais.

  La destination (logement) est obligatoire pour une sortie vers un logement ;
  le motif l'est pour les types qui l'exigent (perte, casse).
*/

import { useState, type FormEvent } from 'react'
import { Button, FormField, Input, Modal, Select, useToast } from '@/components/ui'
import { formatQuantite } from '@/lib/format'
import { enregistrerSortie } from '@/features/stock/api'
import type { LigneStock, LogementDestination, TypeMouvement } from '@/features/stock/types'
import { tr } from '@/i18n/tr'
import { messageErreurApi } from '@/lib/api/erreurs'
import { nouvelUuid } from '@/lib/uuid'

export type FormulaireSortieProps = {
  ouvert: boolean
  onFermer: () => void
  idMagasin: string
  articles: LigneStock[]
  /** Types de mouvement de sortie disponibles (sortie logement, perte, casse). */
  typesSortie: TypeMouvement[]
  /** Logements du chantier, destinations possibles (chargés par l'écran). */
  logements: LogementDestination[]
  onEnregistre: () => void
}

export function FormulaireSortie({
  ouvert,
  onFermer,
  idMagasin,
  articles,
  typesSortie,
  logements,
  onEnregistre,
}: FormulaireSortieProps) {
  const { afficherToast } = useToast()

  const [idArticle, setIdArticle] = useState('')
  const [codeType, setCodeType] = useState('')
  const [quantite, setQuantite] = useState('')
  const [idLogement, setIdLogement] = useState('')
  const [corpsEtat, setCorpsEtat] = useState('')
  const [beneficiaire, setBeneficiaire] = useState('')
  const [motif, setMotif] = useState('')
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  const [enCours, setEnCours] = useState(false)
  // Même identifiant pour chaque nouvel essai de cette saisie : un renvoi
  // après une coupure ne crée pas de doublon (idempotence côté serveur).
  const [uuid, setUuid] = useState(nouvelUuid)

  const articleChoisi = articles.find((article) => article.idArticle === idArticle) ?? null
  const typeChoisi = typesSortie.find((type) => type.code === codeType) ?? null
  const quantiteNombre = Number.parseFloat(quantite.replace(',', '.'))
  const stockDisponible = articleChoisi?.quantite ?? 0

  function reinitialiser() {
    setIdArticle('')
    setCodeType('')
    setQuantite('')
    setIdLogement('')
    setCorpsEtat('')
    setBeneficiaire('')
    setMotif('')
    setErreurs({})
    setUuid(nouvelUuid())
  }

  function fermer() {
    reinitialiser()
    onFermer()
  }

  async function soumettre(evenement: FormEvent) {
    evenement.preventDefault()

    const prochainesErreurs: Record<string, string> = {}
    if (!articleChoisi) {
      prochainesErreurs.article = tr('Choisir un article.')
    }
    if (!typeChoisi) {
      prochainesErreurs.type = tr('Choisir la nature de la sortie.')
    }
    if (!Number.isFinite(quantiteNombre) || quantiteNombre <= 0) {
      prochainesErreurs.quantite = tr('Saisir une quantité supérieure à zéro.')
    } else if (articleChoisi && quantiteNombre > stockDisponible) {
      // Contrôle demandé : pas de sortie au-delà du stock disponible.
      prochainesErreurs.quantite = `Quantité supérieure au stock disponible (${formatQuantite(
        stockDisponible,
        articleChoisi.uniteLibelle,
      )}).`
    }
    if (typeChoisi?.destinationObligatoire && !idLogement) {
      prochainesErreurs.logement = tr(
        'La destination est obligatoire pour une sortie vers un logement.',
      )
    }
    if (typeChoisi?.motifObligatoire && motif.trim() === '') {
      prochainesErreurs.motif = tr('Le motif est obligatoire pour ce type de sortie.')
    }

    setErreurs(prochainesErreurs)
    if (Object.keys(prochainesErreurs).length > 0 || !articleChoisi || !typeChoisi) {
      return
    }

    setEnCours(true)
    try {
      await enregistrerSortie({
        uuid,
        idMagasin,
        idArticle: articleChoisi.idArticle,
        codeTypeMouvement: typeChoisi.code,
        quantite: quantiteNombre,
        codeUnite: articleChoisi.uniteCode,
        idLogement,
        corpsEtat: corpsEtat.trim() === '' ? null : corpsEtat.trim(),
        beneficiaire: beneficiaire.trim() === '' ? null : beneficiaire.trim(),
        motif: motif.trim() === '' ? null : motif.trim(),
      })
      afficherToast({
        ton: 'succes',
        titre: tr('Sortie enregistrée'),
        message: tr('{0} — mouvement horodaté et tracé.', { 0: articleChoisi.designation }),
      })
      fermer()
      onEnregistre()
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr("La sortie n'a pas pu être enregistrée"),
        message: messageErreurApi(erreur),
      })
    } finally {
      setEnCours(false)
    }
  }

  return (
    <Modal
      ouvert={ouvert}
      onFermer={fermer}
      titre={tr('Nouvelle sortie')}
      description={tr("Sortie d'articles vers un logement")}
      actions={
        <>
          <Button variante="secondaire" onClick={fermer} disabled={enCours}>
            {tr('Annuler')}
          </Button>
          <Button variante="primaire" type="submit" form="formulaire-sortie" enChargement={enCours}>
            {tr('Enregistrer la sortie')}
          </Button>
        </>
      }
    >
      <form id="formulaire-sortie" onSubmit={soumettre} className="flex flex-col gap-4" noValidate>
        <FormField libelle={tr('Article')} requis erreur={erreurs.article}>
          {(champ) => (
            <Select
              {...champ}
              invalide={Boolean(erreurs.article)}
              value={idArticle}
              onChange={(evenement) => setIdArticle(evenement.target.value)}
            >
              <option value="">— Choisir un article —</option>
              {articles.map((article) => (
                <option key={article.idArticle} value={article.idArticle}>
                  {article.code} · {article.designation}
                </option>
              ))}
            </Select>
          )}
        </FormField>

        <FormField libelle={tr('Nature de la sortie')} requis erreur={erreurs.type}>
          {(champ) => (
            <Select
              {...champ}
              invalide={Boolean(erreurs.type)}
              value={codeType}
              onChange={(evenement) => setCodeType(evenement.target.value)}
            >
              <option value="">— Choisir —</option>
              {typesSortie.map((type) => (
                <option key={type.code} value={type.code}>
                  {type.libelle}
                </option>
              ))}
            </Select>
          )}
        </FormField>

        <FormField
          libelle={tr('Quantité sortie')}
          requis
          erreur={erreurs.quantite}
          aide={
            articleChoisi
              ? tr('Disponible : {0}', {
                  0: formatQuantite(stockDisponible, articleChoisi.uniteLibelle),
                })
              : undefined
          }
        >
          {(champ) => (
            <Input
              {...champ}
              type="number"
              min={0}
              step="0.001"
              inputMode="decimal"
              invalide={Boolean(erreurs.quantite)}
              value={quantite}
              onChange={(evenement) => setQuantite(evenement.target.value)}
            />
          )}
        </FormField>

        {typeChoisi?.destinationObligatoire !== false && (
          <FormField libelle={tr('Logement de destination')} requis erreur={erreurs.logement}>
            {(champ) => (
              <Select
                {...champ}
                invalide={Boolean(erreurs.logement)}
                value={idLogement}
                onChange={(evenement) => setIdLogement(evenement.target.value)}
              >
                <option value="">— Choisir un logement —</option>
                {logements.map((logement) => (
                  <option key={logement.idLogement} value={logement.idLogement}>
                    {logement.libelle}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        )}

        <FormField libelle={tr("Corps d'état")} aide="Facultatif.">
          {(champ) => (
            <Input
              {...champ}
              value={corpsEtat}
              onChange={(evenement) => setCorpsEtat(evenement.target.value)}
              placeholder={tr('ex. Maçonnerie')}
            />
          )}
        </FormField>

        <FormField libelle={tr('Bénéficiaire')} aide="Facultatif.">
          {(champ) => (
            <Input
              {...champ}
              value={beneficiaire}
              onChange={(evenement) => setBeneficiaire(evenement.target.value)}
              placeholder={tr('ex. Équipe gros œuvre')}
            />
          )}
        </FormField>

        <FormField
          libelle={tr('Motif')}
          requis={typeChoisi?.motifObligatoire === true}
          erreur={erreurs.motif}
          aide={typeChoisi?.motifObligatoire === true ? undefined : 'Facultatif.'}
        >
          {(champ) => (
            <Input
              {...champ}
              invalide={Boolean(erreurs.motif)}
              value={motif}
              onChange={(evenement) => setMotif(evenement.target.value)}
            />
          )}
        </FormField>
      </form>
    </Modal>
  )
}
