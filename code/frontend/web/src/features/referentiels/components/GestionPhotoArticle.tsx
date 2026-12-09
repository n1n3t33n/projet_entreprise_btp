/*
  Photo d'un article dans sa fiche de modification : aperçu, ajout ou
  remplacement, retrait. Réservé aux rôles qui modifient le catalogue (le
  formulaire n'est monté que pour eux ; le serveur vérifie le même droit).

  L'envoi part dès le choix du fichier, indépendamment du bouton
  « Enregistrer » de l'article : la photo a sa propre adresse côté serveur.
*/

import { useRef, useState, type ChangeEvent } from 'react'
import { ImageSquare, Trash } from '@phosphor-icons/react'
import { Button, useToast } from '@/components/ui'
import { envoyerPhotoArticle, retirerPhotoArticle } from '@/features/referentiels/api/photos'
import { TYPES_PHOTO_ACCEPTES, erreurFichierPhoto } from '@/features/referentiels/calculs/photo'
import { VignettePhotoArticle } from '@/components/illustrations'
import { tr } from '@/i18n/tr'

export type GestionPhotoArticleProps = {
  idArticle: string
  designation: string
  codeCategorie: string
  photoMaj: string | null
  /** Appelé après un ajout ou un retrait réussi (nouvelle version ou null). */
  onChange: (photoMaj: string | null) => void
}

export function GestionPhotoArticle({
  idArticle,
  designation,
  codeCategorie,
  photoMaj: photoInitiale,
  onChange,
}: GestionPhotoArticleProps) {
  const { afficherToast } = useToast()
  const champFichier = useRef<HTMLInputElement>(null)
  const [photoMaj, setPhotoMaj] = useState(photoInitiale)
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState<'envoi' | 'retrait' | null>(null)

  function appliquer(nouvelle: string | null, titre: string) {
    setPhotoMaj(nouvelle)
    onChange(nouvelle)
    afficherToast({ ton: 'succes', titre, message: designation })
  }

  async function choisir(evenement: ChangeEvent<HTMLInputElement>) {
    const fichier = evenement.target.files?.[0]
    // Vider le champ permet de choisir à nouveau le même fichier.
    evenement.target.value = ''
    if (!fichier) {
      return
    }
    const refus = erreurFichierPhoto(fichier)
    setErreur(refus ? tr(refus) : null)
    if (refus) {
      return
    }
    setEnCours('envoi')
    try {
      appliquer(await envoyerPhotoArticle(idArticle, fichier), tr('Photo enregistrée'))
    } catch {
      setErreur(tr("La photo n'a pas pu être enregistrée. Vérifiez le fichier et réessayez."))
    } finally {
      setEnCours(null)
    }
  }

  async function retirer() {
    setErreur(null)
    setEnCours('retrait')
    try {
      await retirerPhotoArticle(idArticle)
      appliquer(null, tr('Photo retirée'))
    } catch {
      setErreur(tr("La photo n'a pas pu être retirée. Réessayez."))
    } finally {
      setEnCours(null)
    }
  }

  return (
    <section
      aria-label={tr("Photo de l'article")}
      className="flex items-center gap-4 rounded-carte border border-bordure bg-fond p-3"
    >
      <VignettePhotoArticle
        idArticle={idArticle}
        photoMaj={photoMaj}
        codeFamille={codeCategorie}
        designation={designation}
        taille="md"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-sm text-texte-secondaire">
          {photoMaj
            ? tr('Photo réelle de l’article.')
            : tr('Pas de photo : l’illustration de sa famille est affichée.')}{' '}
          {tr('JPEG, PNG ou WebP, 5 Mo au plus.')}
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={champFichier}
            type="file"
            accept={TYPES_PHOTO_ACCEPTES.join(',')}
            onChange={choisir}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
          />
          <Button
            variante="secondaire"
            taille="sm"
            icone={ImageSquare}
            enChargement={enCours === 'envoi'}
            disabled={enCours !== null}
            onClick={() => champFichier.current?.click()}
          >
            {photoMaj ? tr('Remplacer la photo') : tr('Ajouter une photo')}
          </Button>
          {photoMaj && (
            <Button
              variante="discret"
              taille="sm"
              icone={Trash}
              enChargement={enCours === 'retrait'}
              disabled={enCours !== null}
              onClick={retirer}
            >
              {tr('Retirer la photo')}
            </Button>
          )}
        </div>
        {erreur && (
          <p role="alert" className="text-sm text-danger">
            {erreur}
          </p>
        )}
      </div>
    </section>
  )
}
