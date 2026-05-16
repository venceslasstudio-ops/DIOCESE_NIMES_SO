import { test, expect, type Page } from '@playwright/test'
import { checkA11y } from './fixtures/axe'
import { loginAsRole } from '../fixtures/auth'

async function tryAuth(page: Page): Promise<boolean> {
  try {
    await loginAsRole(page, 'utilisateur-verifie')
    return true
  } catch {
    return false
  }
}

test.describe('a11y — notifications', () => {
  test('no serious or critical violations', async ({ page }) => {
    const authed = await tryAuth(page)
    test.skip(!authed, 'auth fixture indisponible — /api/dev/login-as-role manquant ou seed absent')
    await page.goto('/notifications')
    await checkA11y(page, { reportName: 'notifications' })
  })

  test('single h1', async ({ page }) => {
    const authed = await tryAuth(page)
    test.skip(!authed, 'auth fixture indisponible — /api/dev/login-as-role manquant ou seed absent')
    await page.goto('/notifications')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
