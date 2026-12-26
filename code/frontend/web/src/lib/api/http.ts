/*
  Client HTTP partagé par tous les modules.

  Quand la simulation est active (`lib/mocks`), son adaptateur remplace le
  transport réseau ; les intercepteurs ci-dessous s'appliquent dans les deux
  cas, si bien que la simulation suit le même chemin que le vrai serveur.
*/

import axios from 'axios'
import { doitSignalerExpiration, jetonCourant, signalerSessionExpiree } from '@/lib/api/jeton'
import { installerReessaiApresReveil } from '@/lib/api/reveil'

const baseURL = import.meta.env.VITE_API_BASE_URL ?? '/api'

export const http = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Chaque requête porte le jeton de la session ouverte, sauf si l'appelant en
// fournit un lui-même (la déconnexion part après l'effacement du jeton).
http.interceptors.request.use((config) => {
  const jeton = jetonCourant()
  if (jeton && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${jeton}`)
  }
  return config
})

// Un 401 sur un appel ordinaire : le serveur ne reconnaît plus la session.
http.interceptors.response.use(undefined, (erreur: unknown) => {
  if (
    axios.isAxiosError(erreur) &&
    doitSignalerExpiration(erreur.response?.status, erreur.config?.url)
  ) {
    signalerSessionExpiree()
  }
  return Promise.reject(erreur instanceof Error ? erreur : new Error(String(erreur)))
})

// Requête restée sans réponse : le serveur dort peut-être (hébergement de
// démonstration). On le réveille, puis une lecture est rejouée une fois.
installerReessaiApresReveil(http)
