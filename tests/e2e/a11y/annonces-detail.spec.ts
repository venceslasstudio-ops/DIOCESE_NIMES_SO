import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — annonce detail', () => {
  test('no serious or critical violations', async ({ page }) => {
    // Navigate to first annonce
    await page.goto('/communaute/annonces')
    const link = page.locator('a[href^="/communaute/annonces/"]').first()
    if (await link.isVisible().catch(() => false)) {
      await link.click()
      await page.waitForURL(/\/communaute\/annonces\//)
      await checkA11y(page, { reportName: 'annonce-detail' })
    } else {
      test.skip(true, 'Aucune annonce disponible')
    }
  })

  test('single h1', async ({ page }) => {
    await page.goto('/communaute/annonces')
    const link = page.locator('a[href^="/communaute/annonces/"]').first()
    if (await link.isVisible().catch(() => false)) {
      await link.click()
      await page.waitForURL(/\/communaute\/annonces\//)
      await expect(page.locator('h1')).toHaveCount(1)
    } else {
      test.skip(true, 'Aucune annonce disponible')
    }
  })
})
