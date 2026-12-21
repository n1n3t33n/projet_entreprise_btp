/*
  Création et modification d'un compte nominatif (EF-AUT-01), avec son rôle et
  son périmètre (EF-AUT-02).

  Un seul formulaire pour les deux cas, et pour tous les rôles : ceux du poste
  de pilotage comme ceux du chantier, qui utilisent l'application mobile.

  Mot de passe (arbitrage Q12) : l'administrateur saisit un mot de passe
  initial à la création et le remet à la personne en main propre ; il peut en
  saisir un nouveau plus tard (réinitialisation). Le serveur en vérifie la
  robustesse (12 caractères au moins) ; il n'est jamais relu ni affiché.

  Compte acquéreur (F-16, Q-AY) : il est rattaché à son acquéreur, qui porte
  le logement ; c'est ce rattachement, et non le périmètre, qui borne
  l'espace acquéreur au logement acheté.
*/

import { useEffect, useState, type FormEvent } from 'react'
import { Button, FormField, Input, Modal, Select, useToast } from '@/components/ui'
import { ROLES_COMPTE, type RoleCompte } from '@/app/role-context'
import { useSession } from '@/app/session-context'
import { acquereursProposes, peutChangerStatut } from '@/features/admin/calculs/comptes'
import { creerCompte, modifierCompte } from '@/features/auth/api'
import type {
  AcquereurARattacher,
  Perimetre,
  SaisieCompte,
  StatutCompte,
  Utilisateur,
} from '@/features/auth/types/domaine'
import { tr } from '@/i18n/tr'
import { corpsErreurApi } from '@/lib/api/erreurs'

export type FormulaireCompteProps = {
  ouvert: boolean
  onFermer: () => void
  /** Compte à modifier, ou `null` pour une création. */
  compte: Utilisateur | null
  perimetres: Perimetre[]
  /** Acquéreurs connus, pour rattacher un compte acquéreur. */
  acquereurs: AcquereurARattacher[]
  onEnregistre: () => void
}

type ErreursCompte = {
  identifiant?: string
  nom?: string
  prenom?: string
  perimetre?: string
  acquereur?: string
  motDePasse?: string
}

export function FormulaireCompte({
  ouvert,
  onFermer,
  compte,
  perimetres,
  acquereurs,
  onEnregistre,
}: FormulaireCompteProps) {
  const { afficherToast } = useToast()
  const modeModification = compte !== null
  const { session } = useSession()
  const statutModifiable = peutChangerStatut(compte, session?.utilisateur.id)

  const [identifiant, setIdentifiant] = useState('')
  const [nom, setNom] = useState('')
  const [prenom, setPrenom] = useState('')
  const [fonction, setFonction] = useState('')
  const [role, setRole] = useState<RoleCompte>('responsable_technique')
  const [motDePasse, setMotDePasse] = useState('')
  const [idPerimetre, setIdPerimetre] = useState('')
  const [idAcquereur, setIdAcquereur] = useState('')
  const [statut, setStatut] = useState<StatutCompte>('actif')
  const [erreurs, setErreurs] = useState<ErreursCompte>({})
  const [enCours, setEnCours] = useState(false)

  useEffect(() => {
    if (!ouvert) {
      return
    }
    setIdentifiant(compte?.identifiant ?? '')
    setNom(compte?.nom ?? '')
    setPrenom(compte?.prenom ?? '')
    setFonction(compte?.fonction ?? '')
    setRole(compte?.role ?? 'responsable_technique')
    setIdPerimetre(compte?.idPerimetre ?? perimetres[0]?.id ?? '')
    setIdAcquereur(compte?.idAcquereur ?? '')
    setStatut(compte?.statut ?? 'actif')
    setMotDePasse('')
    setErreurs({})
  }, [ouvert, compte, perimetres])

  async function soumettre(evenement: FormEvent) {
    evenement.preventDefault()

    const prochaines: ErreursCompte = {}
    if (identifiant.trim() === '') {
      prochaines.identifiant = tr('Saisir un identifiant de connexion.')
    }
    if (nom.trim() === '') {
      prochaines.nom = tr('Saisir un nom.')
    }
    if (prenom.trim() === '') {
      prochaines.prenom = tr('Saisir un prénom.')
    }
    if (idPerimetre === '') {
      prochaines.perimetre = tr('Choisir un périmètre.')
    }
    if (role === 'acquereur' && idAcquereur === '') {
      prochaines.acquereur = tr("Choisir l'acquéreur de ce compte.")
    }
    if (!modeModification && motDePasse === '') {
      prochaines.motDePasse = tr('Saisir un mot de passe initial.')
    }
    setErreurs(prochaines)
    if (Object.keys(prochaines).length > 0) {
      return
    }

    const saisie: SaisieCompte = {
      identifiant: identifiant.trim(),
      nom: nom.trim(),
      prenom: prenom.trim(),
      fonction: fonction.trim(),
      role,
      idPerimetre,
      statut,
      idAcquereur: idAcquereur === '' ? null : idAcquereur,
      motDePasse: motDePasse === '' ? undefined : motDePasse,
    }

    setEnCours(true)
    try {
      if (modeModification && compte) {
        await modifierCompte(compte.id, saisie)
      } else {
        await creerCompte(saisie)
      }
      afficherToast({
        ton: 'succes',
        titre: modeModification ? tr('Compte modifié') : tr('Compte créé'),
        message: `${saisie.prenom} ${saisie.nom} · ${saisie.identifiant}`,
      })
      onFermer()
      onEnregistre()
    } catch (erreur) {
      const corps = corpsErreurApi(erreur)
      // Un mot de passe refusé (trop court, trop courant…) se signale sous son champ.
      const refusMotDePasse = corps?.details?.mot_de_passe?.[0]
      if (refusMotDePasse) {
        setErreurs({ motDePasse: refusMotDePasse })
      }
      afficherToast({
        ton: 'danger',
        titre: tr("Le compte n'a pas pu être enregistré"),
        message: corps?.message ?? (erreur instanceof Error ? erreur.message : undefined),
      })
    } finally {
      setEnCours(false)
    }
  }

  return (
    <Modal
      ouvert={ouvert}
      onFermer={onFermer}
      titre={modeModification ? tr('Modifier le compte') : tr('Nouveau compte')}
      description={tr('Compte nominatif, rôle et périmètre')}
      actions={
        <>
          <Button variante="secondaire" onClick={onFermer} disabled={enCours}>
            {tr('Annuler')}
          </Button>
          <Button variante="primaire" type="submit" form="formulaire-compte" enChargement={enCours}>
            {modeModification ? tr('Enregistrer') : tr('Créer le compte')}
          </Button>
        </>
      }
    >
      <form id="formulaire-compte" onSubmit={soumettre} className="flex flex-col gap-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField libelle={tr('Prénom')} requis erreur={erreurs.prenom}>
            {(champ) => (
              <Input
                {...champ}
                invalide={Boolean(erreurs.prenom)}
                value={prenom}
                onChange={(evenement) => setPrenom(evenement.target.value)}
              />
            )}
          </FormField>

          <FormField libelle={tr('Nom')} requis erreur={erreurs.nom}>
            {(champ) => (
              <Input
                {...champ}
                invalide={Boolean(erreurs.nom)}
                value={nom}
                onChange={(evenement) => setNom(evenement.target.value)}
              />
            )}
          </FormField>
        </div>

        <FormField
          libelle={tr('Identifiant de connexion')}
          requis
          erreur={erreurs.identifiant}
          aide={tr('Unique. Sert à se connecter au poste de pilotage.')}
        >
          {(champ) => (
            <Input
              {...champ}
              invalide={Boolean(erreurs.identifiant)}
              value={identifiant}
              onChange={(evenement) => setIdentifiant(evenement.target.value)}
              placeholder="ex. k.n-guessan"
            />
          )}
        </FormField>

        <FormField
          libelle={modeModification ? tr('Nouveau mot de passe') : tr('Mot de passe initial')}
          requis={!modeModification}
          erreur={erreurs.motDePasse}
          aide={
            modeModification
              ? tr('Laisser vide pour garder le mot de passe actuel.')
              : tr('Au moins 12 caractères. À remettre à la personne en main propre.')
          }
        >
          {(champ) => (
            <Input
              {...champ}
              type="password"
              autoComplete="new-password"
              invalide={Boolean(erreurs.motDePasse)}
              value={motDePasse}
              onChange={(evenement) => setMotDePasse(evenement.target.value)}
            />
          )}
        </FormField>

        <FormField
          libelle={tr('Fonction')}
          aide={tr('Intitulé du poste, affiché dans les journaux.')}
        >
          {(champ) => (
            <Input
              {...champ}
              value={fonction}
              onChange={(evenement) => setFonction(evenement.target.value)}
              placeholder="ex. Conducteur de travaux"
            />
          )}
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            libelle={tr('Rôle')}
            requis
            aide={tr('Décide des écrans accessibles, via la matrice.')}
          >
            {(champ) => (
              <Select
                {...champ}
                value={role}
                onChange={(evenement) => setRole(evenement.target.value as RoleCompte)}
              >
                {ROLES_COMPTE.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.libelle}
                  </option>
                ))}
              </Select>
            )}
          </FormField>

          <FormField libelle={tr('Périmètre')} requis erreur={erreurs.perimetre}>
            {(champ) => (
              <Select
                {...champ}
                invalide={Boolean(erreurs.perimetre)}
                value={idPerimetre}
                onChange={(evenement) => setIdPerimetre(evenement.target.value)}
              >
                <option value="">— Choisir —</option>
                {perimetres.map((perimetre) => (
                  <option key={perimetre.id} value={perimetre.id}>
                    {perimetre.libelle}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        </div>

        {role === 'acquereur' && (
          <FormField
            libelle={tr('Acquéreur rattaché')}
            requis
            erreur={erreurs.acquereur}
            aide={tr('Le compte ne verra que le logement de cet acquéreur.')}
          >
            {(champ) => (
              <Select
                {...champ}
                invalide={Boolean(erreurs.acquereur)}
                value={idAcquereur}
                onChange={(evenement) => setIdAcquereur(evenement.target.value)}
              >
                <option value="">{tr('— Choisir —')}</option>
                {acquereursProposes(acquereurs, compte?.id ?? null).map((acquereur) => (
                  <option key={acquereur.id} value={acquereur.id}>
                    {tr('{0} {1} — logement {2}', {
                      0: acquereur.prenom,
                      1: acquereur.nom,
                      2: acquereur.numeroLogement,
                    })}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        )}

        <div className="flex flex-col gap-1">
          <label className="flex items-center gap-2 text-sm text-texte">
            <input
              type="checkbox"
              checked={statut === 'actif'}
              disabled={!statutModifiable}
              aria-describedby={statutModifiable ? undefined : 'statut-propre-compte'}
              onChange={(evenement) => setStatut(evenement.target.checked ? 'actif' : 'inactif')}
              className="size-4 rounded border-bordure text-marine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sarcelle disabled:opacity-50"
            />
            {tr('Compte actif (un compte désactivé ne peut plus se connecter)')}
          </label>
          {!statutModifiable && (
            <p id="statut-propre-compte" className="text-xs text-texte-secondaire">
              {tr(
                'Vous ne pouvez pas désactiver votre propre compte : demandez-le à un autre administrateur.',
              )}
            </p>
          )}
        </div>
      </form>
    </Modal>
  )
}
