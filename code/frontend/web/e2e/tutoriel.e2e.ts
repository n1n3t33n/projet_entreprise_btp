import { expect, test, type Page } from '@playwright/test'
import { COMPTES, ouvrirSession, seConnecter } from './aide'

const bulle = (page: Page) => page.getByRole('dialog').filter({ hasText: /Étape \d+ sur \d+/ })

/** Parcourt toute la visite et rend le nombre d'étapes et les repères éclairés. */
async function parcourirVisite(page: Page): Promise<{ etapes: number; reperes: string[] }> {
  const total = Number(/sur (\d+)/.exec((await bulle(page).textContent()) ?? '')?.[1])
  const reperes: string[] = []
  await bulle(page).getByRole('button', { name: 'Commencer' }).click()

  for (let rang = 2; rang <= total; rang += 1) {
    await expect(bulle(page)).toContainText(`Étape ${rang} sur ${total}`)
    const eclairage = page.locator('[data-eclairage]')
    await expect(eclairage).toBeVisible()
    reperes.push((await eclairage.getAttribute('data-eclairage')) ?? '')
    // La bulle est toujours entière dans la fenêtre.
    await expect(bulle(page)).toBeInViewport({ ratio: 1 })
    await bulle(page)
      .getByRole('button', { name: rang === total ? 'Voir mes missions' : 'Suivant' })
      .click()
  }
  return { etapes: total, reperes }
}

test.describe('tutoriel de démarrage', () => {
  for (const compte of Object.values(COMPTES)) {
    test(`la première connexion ouvre la visite, jusqu’aux missions (${compte})`, async ({
      page,
    }) => {
      await ouvrirSession(page, compte)
      const { etapes, reperes } = await parcourirVisite(page)
      expect(etapes).toBeGreaterThanOrEqual(5)
      expect(reperes.at(-1)).toBe('aide')

      // La fin de la visite ouvre les missions, et la visite ne revient plus seule.
      await expect(page.getByRole('heading', { name: 'Vos premières missions' })).toBeVisible()
      await page.reload()
      await expect(page.getByRole('button', { name: 'Aide et prise en main' })).toBeVisible()
      await expect(bulle(page)).toBeHidden()
    })
  }

  test('une mission cochée le reste, et la visite se rejoue depuis l’aide', async ({ page }) => {
    await seConnecter(page, COMPTES.direction)
    await page.getByRole('button', { name: 'Aide et prise en main' }).click()
    const mission = page.getByRole('checkbox', { name: 'Repérer les articles en rupture' })
    await mission.check()
    await expect(page.getByText('1 sur 4', { exact: true })).toBeVisible()

    await page.getByRole('link', { name: 'Y aller : Repérer les articles en rupture' }).click()
    await expect(page).toHaveURL(/\/stock$/)

    await page.reload()
    await page.getByRole('button', { name: 'Aide et prise en main' }).click()
    await expect(mission).toBeChecked()

    await page.getByRole('button', { name: 'Revoir la visite guidée' }).click()
    await expect(bulle(page)).toContainText('Bienvenue sur ChantierSync')
    await page.keyboard.press('Escape')
    await expect(bulle(page)).toBeHidden()
  })

  test.describe('petit écran', () => {
    test.use({ viewport: { width: 360, height: 740 } })

    test('la bulle reste entière à 360 px', async ({ page }) => {
      await ouvrirSession(page, COMPTES.responsableTechnique)
      await bulle(page).getByRole('button', { name: 'Commencer' }).click()
      for (let rang = 2; rang <= 8; rang += 1) {
        await expect(bulle(page)).toContainText(`Étape ${rang} sur 8`)
        await expect(bulle(page)).toBeInViewport({ ratio: 1 })
        if (rang < 8) {
          await bulle(page).getByRole('button', { name: 'Suivant' }).click()
        }
      }
    })
  })
})
