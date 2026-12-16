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

test.describe('réglages de l’application', () => {
  test('l’administrateur change un réglage, il s’applique, puis il le rétablit', async ({
    page,
  }) => {
    await seConnecter(page, COMPTES.administrateur)
    await page.goto('/administration/reglages')
    const champ = page.getByLabel('Lignes par page dans les listes')
    await expect(champ).toHaveValue('12')

    // Hors bornes : refusé sur place, rien n'est enregistré.
    await champ.fill('3')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('La valeur minimale est 5.')).toBeVisible()

    await champ.fill('5')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('Réglage enregistré')).toBeVisible()

    // La modification est tracée au journal d'audit.
    await page.getByRole('tab', { name: "Journal d'audit" }).click()
    await expect(page.getByText("Modification d'un réglage", { exact: true }).first()).toBeVisible()

    // Les listes suivent aussitôt. On passe par le menu : recharger la page
    // remettrait les données de démonstration à zéro.
    await page.getByRole('navigation').getByRole('link', { name: 'Référentiels' }).click()
    await expect(page.locator('main table tbody tr')).toHaveCount(5)

    await page.getByRole('navigation').getByRole('link', { name: 'Administration' }).click()
    await page.getByRole('tab', { name: 'Réglages' }).click()
    await page.getByRole('button', { name: 'Rétablir' }).click()
    await expect(page.getByLabel('Lignes par page dans les listes')).toHaveValue('12')
  })
})
