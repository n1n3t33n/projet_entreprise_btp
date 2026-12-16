import { expect, type Page } from '@playwright/test'
import { MOT_DE_PASSE_DEMONSTRATION } from '../src/lib/mocks/auth-grand-bassam'

/** Comptes de la simulation (src/lib/mocks/auth-grand-bassam.ts). */
export const COMPTES = {
  direction: 'a.kouassi',
  responsableTechnique: 'k.n-guessan',
  commercial: 's.traore',
  administrateur: 'y.bamba',
} as const

/** Se connecte par l'écran de connexion, comme un utilisateur. */
export async function seConnecter(
  page: Page,
  identifiant: string,
  motDePasse: string = MOT_DE_PASSE_DEMONSTRATION,
): Promise<void> {
  await page.goto('/connexion')
  await page.getByLabel('Identifiant').fill(identifiant)
  await page.getByLabel('Mot de passe').fill(motDePasse)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).not.toHaveURL(/\/connexion/)
}
