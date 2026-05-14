import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — demarches', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/demarches')
    await checkA11y(page, { reportName: 'demarches' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/demarches')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
