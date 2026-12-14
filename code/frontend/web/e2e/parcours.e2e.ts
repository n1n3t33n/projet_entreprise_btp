import { expect, test } from '@playwright/test'
import { COMPTES, seConnecter } from './aide'

test.describe('connexion', () => {
  test('un mauvais mot de passe est refusé sans quitter l’écran', async ({ page }) => {
    await page.goto('/connexion')
    await page.getByLabel('Identifiant').fill(COMPTES.direction)
    await page.getByLabel('Mot de passe').fill('mot-de-passe-faux')
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page).toHaveURL(/\/connexion/)
  })

  test('une page protégée renvoie vers la connexion', async ({ page }) => {
    await page.goto('/stock')
    await expect(page).toHaveURL(/\/connexion/)
  })

  test('un compte valide ouvre le poste de pilotage', async ({ page }) => {
    await seConnecter(page, COMPTES.direction)
    await expect(page.getByRole('navigation').first()).toBeVisible()
  })
})

test.describe('sous-sections', () => {
  test('l’adresse ouvre la sous-section et l’onglet la reflète', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/stock/arborescence')
    await expect(page.getByRole('tab', { name: 'Magasins & familles' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    await page.getByRole('tab', { name: 'Articles' }).click()
    await expect(page).toHaveURL(/\/stock$/)
    await expect(page.getByRole('tab', { name: 'Articles' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  test('une sous-section inconnue retombe sur la vue par défaut', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/stock/inexistante')
    await expect(page.getByRole('tab', { name: 'Articles' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })
})

test.describe('chiffres clés', () => {
  test('un chiffre clé ouvre sa liste filtrée', async ({ page }) => {
    await seConnecter(page, COMPTES.responsableTechnique)
    await page.goto('/avancement')
    const avant = page.url()
    const kpi = page.locator('main a[href*="?"]').first()
    await expect(kpi).toBeVisible()
    await kpi.click()
    await expect(page).not.toHaveURL(avant)
    await expect(page).toHaveURL(/\?/)
  })
})
