import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('/dons', () => {
  test('affiche 6 cartes de donation', async ({ page }) => {
    await page.goto('/dons')
    const cards = page.locator('article').filter({ has: page.locator('h3') })
    await expect(cards).toHaveCount(6)
  })

  test('CTA "Faire un don au denier" ouvre nouvel onglet', async ({ page }) => {
    await page.goto('/dons')
    const cta = page.getByRole('link', { name: /Faire un don au denier/ })
    await expect(cta).toHaveAttribute('target', '_blank')
    await expect(cta).toHaveAttribute('rel', 'noopener noreferrer')
  })

  test('FAQ accordion fonctionne au clavier', async ({ page }) => {
    await page.goto('/dons')
    const firstButton = page.locator('[data-faq-trigger]').first()
    await firstButton.focus()
    await firstButton.press('Enter')
    await expect(firstButton).toHaveAttribute('aria-expanded', 'true')
    await firstButton.press('ArrowDown')
    const secondButton = page.locator('[data-faq-trigger]').nth(1)
    await expect(secondButton).toBeFocused()
  })

  test('axe accessibility : 0 serious/critical violations', async ({ page }) => {
    await page.goto('/dons')
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag21aaa'])
      .analyze()
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    )
    expect(serious).toHaveLength(0)
  })
})
