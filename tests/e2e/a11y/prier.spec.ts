import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — prier', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/prier')
    await checkA11y(page, { reportName: 'prier' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/prier')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
