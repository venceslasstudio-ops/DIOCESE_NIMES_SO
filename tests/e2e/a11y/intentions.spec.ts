import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — intentions', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/prier/intentions')
    await checkA11y(page, { reportName: 'intentions' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/prier/intentions')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
