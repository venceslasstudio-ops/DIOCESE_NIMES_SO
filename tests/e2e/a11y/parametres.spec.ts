import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — parametres', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/parametres')
    await checkA11y(page, { reportName: 'parametres' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/parametres')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
