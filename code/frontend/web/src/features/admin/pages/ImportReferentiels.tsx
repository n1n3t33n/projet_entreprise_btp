/*
  Import CSV des référentiels (EF-ADM-02 ; UC-4 « Importer les données initiales
  en CSV », acteur Administrateur). Charte § 9.2, écran 14.

  L'import se fait en deux temps, pour qu'une erreur de fichier ne touche jamais
  les données :
  1. ANALYSER : le serveur valide le contenu ligne par ligne et renvoie un
     rapport (lignes valides, lignes en erreur avec leur motif). Rien n'est
     écrit.
  2. IMPORTER : après avoir vu le rapport, l'administrateur confirme ; seules
     les lignes valides sont importées, et l'action est journalisée (EF-AUT-08).

  L'import, qui écrit en masse, exige la permission `api.import.creer` : un
  compte à qui l'on ouvrirait l'écran sans elle voit le formulaire désactivé.
  Les colonnes attendues et un exemple sont affichés pour chaque cible
  (config/import-csv) ; un fichier refusé en bloc (colonne inconnue ou
  manquante, fichier vide) affiche la raison donnée par le serveur.
*/

import { useMemo, useState } from 'react'
import { FileArrowUp, MagnifyingGlass } from '@phosphor-icons/react'
import {
  Button,
  Card,
  type ColonneTable,
  FormField,
  Select,
  StatusPill,
  Table,
  Textarea,
  useToast,
} from '@/components/ui'
import { analyserImport, confirmerImport } from '@/features/admin/api/import-csv'
import { CIBLES_IMPORT, DESCRIPTION_CIBLE } from '@/features/admin/config/import-csv'
import type { CibleImport, LigneImport, RapportImport } from '@/features/admin/types/import-csv'
import { tr } from '@/i18n/tr'
import { messageErreurApi } from '@/lib/api/erreurs'

export type ImportReferentielsProps = {
  /** Autorise l'analyse et l'import (permission `api.import.creer`). */
  peutImporter: boolean
}

export function ImportReferentiels({ peutImporter }: ImportReferentielsProps) {
  const { afficherToast } = useToast()

  const [cible, setCible] = useState<CibleImport>('articles')
  const [contenu, setContenu] = useState('')
  const [rapport, setRapport] = useState<RapportImport | null>(null)
  const [analyseEnCours, setAnalyseEnCours] = useState(false)
  const [importEnCours, setImportEnCours] = useState(false)
  const description = DESCRIPTION_CIBLE[cible]

  const peutAnalyser = peutImporter && contenu.trim() !== ''
  const peutConfirmer =
    peutImporter && rapport !== null && rapport.cible === cible && rapport.nombreValides > 0

  // Changer de cible ou de contenu invalide le rapport : il ne décrit plus ce
  // qui est à l'écran.
  function changerCible(valeur: CibleImport) {
    setCible(valeur)
    setRapport(null)
  }

  function changerContenu(valeur: string) {
    setContenu(valeur)
    setRapport(null)
  }

  async function analyser() {
    setAnalyseEnCours(true)
    try {
      setRapport(await analyserImport(cible, contenu))
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr("L'analyse a échoué"),
        message: messageErreurApi(erreur),
      })
    } finally {
      setAnalyseEnCours(false)
    }
  }

  async function importer() {
    setImportEnCours(true)
    try {
      const resultat = await confirmerImport(cible, contenu)
      afficherToast({
        ton: 'succes',
        titre: tr('Import effectué'),
        message: tr('{0} ligne(s) importée(s) dans « {1} ».', {
          0: resultat.nombreImportees,
          1: DESCRIPTION_CIBLE[cible].libelle,
        }),
      })
      setContenu('')
      setRapport(null)
    } catch (erreur) {
      afficherToast({
        ton: 'danger',
        titre: tr("L'import a échoué"),
        message: messageErreurApi(erreur),
      })
    } finally {
      setImportEnCours(false)
    }
  }

  const colonnes: ColonneTable<LigneImport>[] = useMemo(() => {
    if (!rapport) {
      return []
    }
    const colonnesDonnees = rapport.colonnes.map<ColonneTable<LigneImport>>((nom, index) => ({
      cle: `col-${index}`,
      entete: nom,
      rendu: (ligne) => <span className="text-sm text-texte">{ligne.valeurs[index] ?? ''}</span>,
    }))
    return [
      {
        cle: 'numero',
        entete: tr('Ligne'),
        largeur: '5rem',
        rendu: (ligne) => <span className="text-xs text-texte-secondaire">{ligne.numero}</span>,
      },
      ...colonnesDonnees,
      {
        cle: 'etat',
        entete: tr('État'),
        largeur: '16rem',
        rendu: (ligne) =>
          ligne.erreur ? (
            <StatusPill ton="danger" taille="sm" libelle={ligne.erreur} />
          ) : (
            <StatusPill ton="succes" taille="sm" libelle={tr('Valide')} />
          ),
      },
    ]
  }, [rapport])

  return (
    <Card
      titre={tr('Import CSV des référentiels')}
      description={tr(
        "Charger en une fois les données initiales d'un référentiel, après contrôle ligne par ligne",
      )}
      actions={
        peutImporter ? undefined : (
          <StatusPill ton="neutre" taille="sm" libelle={tr('Lecture seule')} />
        )
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[18rem,1fr]">
        <div className="flex flex-col gap-4">
          <FormField libelle={tr('Référentiel à importer')}>
            {(champ) => (
              <Select
                {...champ}
                value={cible}
                disabled={!peutImporter}
                onChange={(evenement) => changerCible(evenement.target.value as CibleImport)}
              >
                {CIBLES_IMPORT.map((valeur) => (
                  <option key={valeur} value={valeur}>
                    {DESCRIPTION_CIBLE[valeur].libelle}
                  </option>
                ))}
              </Select>
            )}
          </FormField>

          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-texte-secondaire">{tr('Colonnes du fichier')}</p>
            <ul className="flex flex-wrap gap-1.5" aria-label={tr('Colonnes du fichier')}>
              {description.colonnes.map((colonne) => (
                <li key={colonne.nom}>
                  <StatusPill
                    ton={colonne.obligatoire ? 'information' : 'neutre'}
                    taille="sm"
                    libelle={colonne.obligatoire ? `${colonne.nom} *` : colonne.nom}
                  />
                </li>
              ))}
            </ul>
            <p className="text-xs text-texte-secondaire">
              {tr(
                '* obligatoire. Les colonnes se reconnaissent à leur nom, dans n’importe quel ordre.',
              )}
            </p>
            <Button
              variante="discret"
              taille="sm"
              onClick={() => changerContenu(description.exemple)}
              disabled={!peutImporter}
            >
              {tr("Partir de l'exemple")}
            </Button>
          </div>

          <div className="flex flex-col gap-2">
            <Button
              variante="secondaire"
              icone={MagnifyingGlass}
              onClick={analyser}
              disabled={!peutAnalyser}
              enChargement={analyseEnCours}
              pleineLargeur
            >
              {tr('Analyser le fichier')}
            </Button>
            <Button
              variante="primaire"
              icone={FileArrowUp}
              onClick={importer}
              disabled={!peutConfirmer}
              enChargement={importEnCours}
              pleineLargeur
            >
              {rapport && rapport.nombreValides > 0
                ? tr('Importer {0} ligne(s)', { 0: rapport.nombreValides })
                : tr('Importer')}
            </Button>
          </div>
        </div>

        <FormField
          libelle={tr('Contenu CSV')}
          aide={tr(
            'Première ligne = en-tête. Séparateur « ; » ou « , ». Une ligne par enregistrement.',
          )}
        >
          {(champ) => (
            <Textarea
              {...champ}
              value={contenu}
              disabled={!peutImporter}
              onChange={(evenement) => changerContenu(evenement.target.value)}
              rows={10}
              placeholder={description.exemple}
              className="font-mono text-xs"
            />
          )}
        </FormField>
      </div>

      {rapport && (
        <div className="mt-6 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill ton="succes" libelle={`${rapport.nombreValides} ligne(s) valide(s)`} />
            {rapport.nombreErreurs > 0 && (
              <StatusPill ton="danger" libelle={`${rapport.nombreErreurs} ligne(s) en erreur`} />
            )}
            {rapport.nombreErreurs > 0 && (
              <span className="text-xs text-texte-secondaire">
                {tr('Les lignes en erreur ne seront pas importées.')}
              </span>
            )}
          </div>

          <Table
            intitule={tr("Aperçu de l'import")}
            colonnes={colonnes}
            lignes={rapport.lignes}
            cleLigne={(ligne) => String(ligne.numero)}
            parPage={10}
            messageVide={tr('Aucune ligne de données dans le fichier.')}
            lectureSeule
          />
        </div>
      )}
    </Card>
  )
}
