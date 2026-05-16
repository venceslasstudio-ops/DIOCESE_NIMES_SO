import { test, expect, type Page } from '@playwright/test'
import { checkA11y } from './fixtures/axe'
import { loginAsRole } from '../fixtures/auth'

async function tryAuthAndNavigate(page: Page, url: string): Promise<boolean> {
  try {
    await loginAsRole(page, 'utilisateur-verifie')
  } catch {
    return false
  }
  await page.goto(url)
  return !page.url().includes('/connexion')
}

test.describe('a11y — notifications', () => {
  test('no serious or critical violations', async ({ page }) => {
    const ok = await tryAuthAndNavigate(page, '/notifications')
    test.skip(!ok, 'auth fixture indisponible (endpoint ou seed) ou cookies non propagés')
    await checkA11y(page, { reportName: 'notifications' })
  })

  test('single h1', async ({ page }) => {
    const ok = await tryAuthAndNavigate(page, '/notifications')
    test.skip(!ok, 'auth fixture indisponible (endpoint ou seed) ou cookies non propagés')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
