import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — homelies', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/prier/homelies')
    await checkA11y(page, { reportName: 'homelies' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/prier/homelies')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
