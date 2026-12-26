/*
  Couche d'accès de l'authentification, jouée sur la simulation : elle suit le
  même contrat que le serveur (codes de rôle en majuscules, droits renvoyés à
  la connexion, jeton exigé partout sauf à la connexion, mot de passe initial
  obligatoire).
*/

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { chargerDroits, enregistrerDroits } from '@/features/admin/api'
import {
  ErreurConnexion,
  creerCompte,
  listerAcquereurs,
  mapperUtilisateur,
  lireMesDroits,
  seConnecter,
} from '@/features/auth/api'
import { corpsErreurApi } from '@/lib/api/erreurs'
import { http } from '@/lib/api/http'
import { definirJeton, siSessionExpiree } from '@/lib/api/jeton'
import { adaptateurMock } from '@/lib/mocks/adaptateur'
import { MOT_DE_PASSE_DEMONSTRATION } from '@/lib/mocks/auth-grand-bassam'

beforeAll(() => {
  http.defaults.adapter = adaptateurMock
})

afterEach(() => {
  definirJeton(null)
  siSessionExpiree(null)
})

const connecter = (identifiant: string) =>
  seConnecter({ identifiant, motDePasse: MOT_DE_PASSE_DEMONSTRATION })

const echecDe = (promesse: Promise<unknown>): Promise<unknown> =>
  promesse.then(
    () => null,
    (erreur: unknown) => erreur,
  )

describe('seConnecter', () => {
  it('ouvre la session avec le rôle du web et les droits du compte', async () => {
    const session = await connecter('y.bamba')
    expect(session.utilisateur.role).toBe('administrateur')
    expect(session.ecrans).toContain('administration')
    expect(session.permissions).toContain('api.droits.lire')
  })

  it('ne donne à un compte que ses propres écrans', async () => {
    const session = await connecter('s.traore')
    expect(session.ecrans).toEqual(['avancement'])
    expect(session.permissions).not.toContain('api.droits.lire')
  })

  it('refuse un compte de terrain sur le poste de pilotage', async () => {
    const echec = await echecDe(connecter('magasinier'))
    expect(echec).toBeInstanceOf(ErreurConnexion)
    expect((echec as ErreurConnexion).echec.motif).toBe('sans_acces_web')
  })

  it('qualifie un mauvais mot de passe', async () => {
    const echec = await echecDe(seConnecter({ identifiant: 'a.kouassi', motDePasse: 'faux' }))
    expect(echec).toBeInstanceOf(ErreurConnexion)
    expect((echec as ErreurConnexion).echec.motif).toBe('identifiants')
  })
})

describe('jeton de session', () => {
  it('accompagne chaque requête', async () => {
    const session = await connecter('k.n-guessan')
    definirJeton(session.jeton)
    const droits = await lireMesDroits()
    expect(droits.ecrans).toEqual(session.ecrans)
  })

  it('une route protégée est refusée sans session', async () => {
    await expect(chargerDroits()).rejects.toThrow()
  })

  it('un jeton refusé ferme la session', async () => {
    const expiree = vi.fn()
    siSessionExpiree(expiree)
    definirJeton('JETON-INCONNU-1')
    await expect(lireMesDroits()).rejects.toThrow()
    expect(expiree).toHaveBeenCalledOnce()
  })
})

describe('matrice et comptes', () => {
  beforeEach(async () => {
    definirJeton((await connecter('y.bamba')).jeton)
  })

  it('convertit les codes de rôle de l’API en codes du web', async () => {
    const etat = await chargerDroits()
    const codes = etat.roles.map((role) => role.code)
    expect(codes).toContain('responsable_technique')
    expect(codes).toContain('magasinier')
    expect(etat.accordes.every((droit) => droit.codeRole === droit.codeRole.toLowerCase())).toBe(
      true,
    )
  })

  it('n’enregistre que les droits d’écran, sans toucher aux autres modules', async () => {
    let envoi: unknown = null
    const adaptateur = http.defaults.adapter
    http.defaults.adapter = (config) => {
      envoi = JSON.parse(String(config.data))
      return Promise.resolve({ data: [], status: 200, statusText: 'OK', headers: {}, config })
    }
    try {
      await enregistrerDroits([
        {
          codeRole: 'administrateur',
          codePermission: 'ecran.administration.lire',
          portee: 'globale',
        },
        { codeRole: 'administrateur', codePermission: 'api.droits.lire', portee: 'globale' },
      ])
    } finally {
      http.defaults.adapter = adaptateur
    }
    expect(envoi).toEqual({
      modules: ['ecran'],
      droits: [
        {
          role_code_role: 'ADMINISTRATEUR',
          permission_code_permission: 'ecran.administration.lire',
          portee: 'GLOBALE',
        },
      ],
    })
  })

  it('exige un mot de passe initial à la création d’un compte', async () => {
    const echec = await echecDe(
      creerCompte({
        identifiant: 'nouveau',
        nom: 'Essai',
        prenom: 'Compte',
        fonction: '',
        role: 'technicien',
        idPerimetre: 'PER-CH-GB',
        statut: 'actif',
        idAcquereur: null,
      }),
    )
    expect(corpsErreurApi(echec)?.details?.mot_de_passe).toHaveLength(1)
  })

  it('refuse de rattacher un acquéreur qui a déjà un compte (RG-D10)', async () => {
    const echec = await echecDe(
      creerCompte({
        identifiant: 'second.compte',
        nom: 'Diallo',
        prenom: 'Mariam',
        fonction: '',
        role: 'acquereur',
        idPerimetre: 'PER-CH-GB',
        statut: 'actif',
        idAcquereur: 'ACQ-A01',
        motDePasse: 'Logement-A01-2026',
      }),
    )
    expect(corpsErreurApi(echec)?.details?.acquereur_id_acquereur).toEqual([
      'Cet acquéreur a déjà un compte.',
    ])
  })

  it('liste les acquéreurs avec le compte qui leur est rattaché', async () => {
    const acquereurs = await listerAcquereurs()
    expect(acquereurs.map((a) => [a.numeroLogement, a.idCompte])).toEqual([
      ['A01', 'USR-005'],
      ['B02', null],
    ])
  })
})

describe('correspondance d’un compte', () => {
  // Le serveur sert ainsi un membre d'équipe sans accès (aucune affectation) :
  // rôle et périmètre à `null`. Cas absent de la simulation, vu sur le site hébergé.
  const membreSansAcces = {
    id_utilisateur: 'USR-900',
    identifiant: 'a.kone',
    nom: 'Koné',
    prenom: 'Adama',
    fonction: 'Maçon',
    statut: 'ACTIF',
    date_creation: '2026-09-10T00:00:00Z',
    role_code_role: null,
    perimetre_id_perimetre: null,
    libelle_perimetre: null,
    acquereur_id_acquereur: null,
  }

  it('garde un membre sans accès sans rôle ni périmètre, sans planter', () => {
    const compte = mapperUtilisateur(membreSansAcces)
    expect(compte.role).toBeNull()
    expect(compte.idPerimetre).toBeNull()
    expect(compte.libellePerimetre).toBeNull()
  })

  it('n’attribue jamais un rôle inconnu plus large que le plus restreint', () => {
    expect(mapperUtilisateur({ ...membreSansAcces, role_code_role: 'INCONNU' }).role).toBe(
      'acquereur',
    )
  })
})
