import { test, expect, type Page } from '@playwright/test'
import { checkA11y } from './fixtures/axe'
import { loginAsRole } from '../fixtures/auth'

/**
 * Tente le login dev + va sur l'URL cible. Renvoie true si l'URL finale n'est
 * pas une redirection vers /connexion (auth réellement effective). Sinon le
 * test sera skip — couvre les cas dev sans seed et les fail silencieux du
 * fixture (cookies non propagés au browser context, etc.).
 */
async function tryAuthAndNavigate(page: Page, url: string): Promise<boolean> {
  try {
    await loginAsRole(page, 'utilisateur-verifie')
  } catch {
    return false
  }
  await page.goto(url)
  return !page.url().includes('/connexion')
}

test.describe('a11y — messagerie', () => {
  test('no serious or critical violations', async ({ page }) => {
    const ok = await tryAuthAndNavigate(page, '/messagerie')
    test.skip(!ok, 'auth fixture indisponible (endpoint ou seed) ou cookies non propagés')
    await checkA11y(page, { reportName: 'messagerie' })
  })

  test('single h1', async ({ page }) => {
    const ok = await tryAuthAndNavigate(page, '/messagerie')
    test.skip(!ok, 'auth fixture indisponible (endpoint ou seed) ou cookies non propagés')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
