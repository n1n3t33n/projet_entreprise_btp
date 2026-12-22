import { expect, type Page } from '@playwright/test'
import { MOT_DE_PASSE_DEMONSTRATION } from '../src/lib/mocks/auth-grand-bassam'

/** Comptes du poste de pilotage dans la simulation (src/lib/mocks/auth-grand-bassam.ts). */
export const COMPTES = {
  direction: 'a.kouassi',
  responsableTechnique: 'k.n-guessan',
  commercial: 's.traore',
  administrateur: 'y.bamba',
  acquereur: 'm.diallo',
  // Poste de pilotage limité à l'écran Équipes (EF-REF-06).
  chefChantier: 'chef',
} as const

/** Compte de terrain : il se sert du mobile, le poste de pilotage le refuse. */
export const COMPTE_TERRAIN = 'magasinier'

/** Se connecte par l'écran de connexion : la visite guidée s'ouvre, comme la première fois. */
export async function ouvrirSession(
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

/** Se connecte et passe la visite guidée, pour les parcours qui ne la testent pas. */
export async function seConnecter(page: Page, identifiant: string): Promise<void> {
  await ouvrirSession(page, identifiant)
  await page.getByRole('button', { name: 'Passer la visite' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
}
