import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — dons', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/dons')
    await checkA11y(page, { reportName: 'dons' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/dons')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
