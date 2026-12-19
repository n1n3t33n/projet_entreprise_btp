import { defineConfig } from '@playwright/test'

/*
  Parcours d'authentification contre le vrai serveur Django.

  Prérequis : le serveur tourne (par défaut sur http://127.0.0.1:8000, sinon
  VITE_PROXY_API) avec les données de démonstration, et E2E_MOT_DE_PASSE
  contient le mot de passe de démonstration (DEMO_MOT_DE_PASSE du serveur).
  L'application tourne sans simulation ; Vite relaie `/api` vers le serveur.

  Les parcours s'enchaînent un à un : la connexion est limitée en débit côté
  serveur (20 par minute et par adresse).
*/

const PORT = 5289

export default defineConfig({
  testDir: './e2e',
  testMatch: 'api-reelle.e2e.ts',
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: 'chrome',
    locale: 'fr-FR',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite --port ${PORT} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    env: { VITE_USE_MOCKS: 'false', VITE_API_BASE_URL: '/api' },
    timeout: 60_000,
  },
})
