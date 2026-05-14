import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — annonces feed', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/communaute/annonces')
    await checkA11y(page, { reportName: 'annonces-feed' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/communaute/annonces')
    await expect(page.locator('h1')).toHaveCount(1)
  })
})
