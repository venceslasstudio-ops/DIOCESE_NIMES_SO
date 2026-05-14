import { test, expect } from '@playwright/test'
import { checkA11y } from './fixtures/axe'

test.describe('a11y — connexion', () => {
  test('no serious or critical violations', async ({ page }) => {
    await page.goto('/connexion')
    await checkA11y(page, { reportName: 'connexion' })
  })

  test('single h1', async ({ page }) => {
    await page.goto('/connexion')
    await expect(page.locator('h1')).toHaveCount(1)
  })

  test('form inputs have associated labels', async ({ page }) => {
    await page.goto('/connexion')
    const inputs = page.locator('input')
    const count = await inputs.count()
    for (let i = 0; i < count; i++) {
      const input = inputs.nth(i)
      const ariaLabel = await input.getAttribute('aria-label')
      const ariaLabelledBy = await input.getAttribute('aria-labelledby')
      const id = await input.getAttribute('id')
      let hasLabel = !!ariaLabel || !!ariaLabelledBy
      if (id) {
        const label = page.locator(`label[for="${id}"]`)
        hasLabel = hasLabel || (await label.count()) > 0
      }
      expect(hasLabel, `input ${i} must have a label`).toBe(true)
    }
  })
})
