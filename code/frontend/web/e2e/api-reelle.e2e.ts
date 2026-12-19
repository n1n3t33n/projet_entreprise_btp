/*
  Parcours d'authentification joués contre le vrai serveur Django (données de
  démonstration chargées par `charger_demo`). Lancement :
  `npm run test:e2e:api` (voir playwright.api-reelle.config.ts).

  Le mot de passe des comptes de démonstration est lu dans E2E_MOT_DE_PASSE,
  jamais écrit ici ; sans lui, ces parcours sont ignorés.
*/

import { expect, test, type Page } from '@playwright/test'
import { COMPTE_TERRAIN, COMPTES } from './aide'

const MOT_DE_PASSE = process.env.E2E_MOT_DE_PASSE ?? ''

test.skip(MOT_DE_PASSE === '', 'E2E_MOT_DE_PASSE absent : parcours contre le serveur ignorés.')

async function remplirConnexion(page: Page, identifiant: string): Promise<void> {
  await page.goto('/connexion')
  await page.getByLabel('Identifiant').fill(identifiant)
  await page.getByLabel('Mot de passe').fill(MOT_DE_PASSE)
  await page.getByRole('button', { name: 'Se connecter' }).click()
}

async function connecter(page: Page, identifiant: string): Promise<void> {
  await remplirConnexion(page, identifiant)
  await expect(page).not.toHaveURL(/\/connexion/)
  await page.getByRole('button', { name: 'Passer la visite' }).click()
}

const menu = (page: Page) => page.getByRole('navigation', { name: 'Navigation principale' }).first()

test.describe.configure({ mode: 'serial' })

test.describe('authentification contre le serveur', () => {
  test('l’administrateur voit ses écrans et lit la matrice des droits', async ({ page }) => {
    await connecter(page, COMPTES.administrateur)
    await expect(menu(page).getByRole('link', { name: 'Administration' })).toBeVisible()
    await expect(menu(page).getByRole('link', { name: 'Stock' })).toHaveCount(0)

    await page.goto('/administration')
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('le commercial ne voit que l’avancement, même par l’adresse', async ({ page }) => {
    await connecter(page, COMPTES.commercial)
    await expect(menu(page).getByRole('link', { name: 'Avancement' })).toBeVisible()
    await expect(menu(page).getByRole('link', { name: 'Administration' })).toHaveCount(0)

    await page.goto('/administration')
    await expect(page).toHaveURL(/\/avancement/)
  })

  test('un compte de terrain est renvoyé vers l’application mobile', async ({ page }) => {
    await remplirConnexion(page, COMPTE_TERRAIN)
    await expect(page.getByRole('alert')).toContainText('application mobile')
    await expect(page).toHaveURL(/\/connexion/)
  })

  test('une session refusée par le serveur ramène à la connexion', async ({ page }) => {
    await connecter(page, COMPTES.direction)
    await page.evaluate(() => {
      const cle = 'chantiersync.session'
      const session = JSON.parse(window.sessionStorage.getItem(cle) ?? '{}') as object
      window.sessionStorage.setItem(cle, JSON.stringify({ ...session, jeton: 'jeton-inconnu' }))
    })
    await page.reload()
    await expect(page).toHaveURL(/\/connexion/)
    await expect(page.getByRole('status')).toContainText('session a pris fin')
  })

  test('la déconnexion ferme la session', async ({ page }) => {
    await connecter(page, COMPTES.responsableTechnique)
    await page.getByRole('button', { name: 'Se déconnecter' }).first().click()
    await expect(page).toHaveURL(/\/connexion/)
    await page.goto('/stock')
    await expect(page).toHaveURL(/\/connexion/)
  })
})

/*
  Référentiels, paramétrage, gammes et import (F-11). Les actions affichées
  suivent les permissions servies par le serveur. Les écritures réenregistrent
  des valeurs inchangées, et l'import s'arrête à l'analyse : rejouer ces
  parcours ne modifie pas les données de démonstration.
*/
test.describe('référentiels et paramétrage contre le serveur', () => {
  test('le responsable technique tient la structure, pas le catalogue', async ({ page }) => {
    await connecter(page, COMPTES.responsableTechnique)
    await page.goto('/referentiels')
    await expect(page.getByRole('table')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Nouvel article' })).toHaveCount(0)

    await page.goto('/referentiels/chantiers')
    await page.getByRole('treeitem', { level: 3 }).first().click()
    const detail = page.getByRole('main')
    await expect(detail.getByText(/^(À venir|En cours|Livré)$/).first()).toBeVisible()
    await detail.getByRole('button', { name: 'Modifier' }).last().click()
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('Logement modifié')).toBeVisible()
  })

  test('le responsable technique réenregistre un paramètre de son chantier', async ({ page }) => {
    await connecter(page, COMPTES.responsableTechnique)
    await page.goto('/parametrage')
    const lignes = page.getByRole('row')
    await expect(lignes.nth(1)).toBeVisible()
    await lignes.nth(1).getByRole('button', { name: 'Modifier' }).click()
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('Paramètre modifié')).toBeVisible()

    await page.goto('/gammes/corps')
    await expect(page.getByRole('button', { name: "Nouveau corps d'état" })).toBeVisible()
  })

  test("l'administrateur tient le catalogue et analyse un import", async ({ page }) => {
    await connecter(page, COMPTES.administrateur)
    await page.goto('/referentiels')
    await expect(page.getByRole('button', { name: 'Nouvel article' })).toBeVisible()

    await page.goto('/administration/import')
    await page.getByLabel('Référentiel à importer').selectOption('magasins')
    await page.getByRole('button', { name: "Partir de l'exemple" }).click()
    await page.getByRole('button', { name: 'Analyser le fichier' }).click()
    await expect(page.getByText('1 ligne(s) valide(s)')).toBeVisible()

    await page.getByLabel('Contenu CSV').fill('code;nom;ville\nMAG-X;Magasin;Abidjan')
    await page.getByRole('button', { name: 'Analyser le fichier' }).click()
    await expect(page.getByText(/Colonne\(s\) inconnue\(s\) : ville/)).toBeVisible()
  })
})
