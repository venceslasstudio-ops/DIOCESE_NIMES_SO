import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — messagerie', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/messagerie')
    await checkA11y(page, { reportName: 'messagerie' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/messagerie')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
