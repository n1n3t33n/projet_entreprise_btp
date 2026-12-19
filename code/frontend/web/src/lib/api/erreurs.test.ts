/*
  Lecture des refus du serveur : la phrase montrée à la personne est la plus
  précise disponible (raison d'un champ, puis message, puis repli).
*/

import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'
import { messageErreurApi } from '@/lib/api/erreurs'

function refus(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() }
  const reponse = { data, status, statusText: '', headers: {}, config } as AxiosResponse
  return new AxiosError(`Request failed with status code ${status}`, 'ERR', config, null, reponse)
}

describe('messageErreurApi', () => {
  it('préfère la raison donnée pour un champ', () => {
    const erreur = refus(400, {
      motif: 'DONNEES_INVALIDES',
      message: 'Certaines informations sont manquantes ou incorrectes.',
      details: { contenu: ['Le fichier est vide.'] },
    })
    expect(messageErreurApi(erreur)).toBe('Le fichier est vide.')
  })

  it('rend le message d’un refus 409, qui explique la règle', () => {
    const erreur = refus(409, { motif: 'GAMME_VIDE', message: 'Ajoutez au moins une étape.' })
    expect(messageErreurApi(erreur)).toBe('Ajoutez au moins une étape.')
  })

  it('se replie sur le message technique sans corps lisible', () => {
    expect(messageErreurApi(new Error('Network Error'))).toBe('Network Error')
    expect(messageErreurApi('inconnu')).toBeUndefined()
  })
})
