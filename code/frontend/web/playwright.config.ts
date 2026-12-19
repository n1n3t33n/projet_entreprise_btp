import { defineConfig } from '@playwright/test'

/*
  Tests de bout en bout du poste de pilotage (parcours critiques).

  L'application tourne en mode simulation (VITE_USE_MOCKS=true, latence 0) :
  aucun serveur Django n'est nécessaire et les données de démonstration sont
  identiques d'un passage à l'autre. Le navigateur est le Chrome installé sur
  le poste (aucun téléchargement de navigateur).

  Les fichiers se terminent par `.e2e.ts` pour ne pas être ramassés par
  Vitest (tests unitaires, motif `*.test.ts`).
*/

const PORT = 5288

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  // Parcours contre le vrai serveur : configuration à part (playwright.api-reelle.config.ts).
  testIgnore: 'api-reelle.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Résultats écrits à chaque exécution dans code/rapports/web/ (repris par
  // le rapport de tests commun, outils/rapport_tests.py).
  reporter: [
    ['list'],
    ['junit', { outputFile: '../../rapports/web/e2e.xml' }],
    ['html', { outputFolder: '../../rapports/web/e2e', open: 'never' }],
  ],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: 'chrome',
    locale: 'fr-FR',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite --port ${PORT} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: { VITE_USE_MOCKS: 'true', VITE_MOCK_LATENCE_MS: '0' },
    timeout: 60_000,
  },
})
