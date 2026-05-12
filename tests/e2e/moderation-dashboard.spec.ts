import { test, expect } from '@playwright/test'
import { loginAsRole, logout } from './fixtures/auth'

test.describe('moderation dashboard', () => {
  test.afterEach(async ({ page }) => {
    await logout(page)
  })

  test('redirects non-moderator to admin', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/admin/moderation')
    await expect(page).toHaveURL(/\/admin/)
  })

  test('dashboard loads for moderator', async ({ page }) => {
    await loginAsRole(page, 'moderateur')
    await page.goto('/admin/moderation')
    await expect(page.locator('text=Dashboard de modération')).toBeVisible()
    await expect(page.locator('nav[aria-label="Onglets de modération"]')).toBeVisible()
  })

  test('signalements tab shows filters', async ({ page }) => {
    await loginAsRole(page, 'moderateur')
    await page.goto('/admin/moderation?tab=signalements')
    await expect(page.locator('select')).toContainText('En attente')
    await expect(page.locator('table')).toBeVisible()
  })

  test('audit tab export button visible for super-admin only', async ({ page }) => {
    await loginAsRole(page, 'super-admin')
    await page.goto('/admin/moderation?tab=audit')
    await expect(page.locator('text=Export CSV')).toBeVisible()
  })

  test('audit tab hides export button for moderator', async ({ page }) => {
    await loginAsRole(page, 'moderateur')
    await page.goto('/admin/moderation?tab=audit')
    await expect(page.locator('text=Export CSV')).not.toBeVisible()
  })

  test('axe accessibility check', async ({ page }) => {
    await loginAsRole(page, 'moderateur')
    await page.goto('/admin/moderation')
    const violations = await page.evaluate(async () => {
      // @ts-expect-error axe-core injected
      const results = await axe.run()
      return results.violations
    })
    expect(violations).toHaveLength(0)
  })
})
