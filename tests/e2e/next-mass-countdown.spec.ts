import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('NextMassCountdown', () => {
  test('affiche le countdown sur la home avec une paroisse par défaut', async ({ page }) => {
    await page.goto('/')
    const countdown = page.locator('text=Prochaine messe')
    await expect(countdown).toBeVisible()
  })

  test('change de countdown quand on change de paroisse via le sélecteur', async ({ page }) => {
    await page.goto('/?paroisse=bethleem')
    const initial = await page.locator('time').textContent()

    // Clique sur le ParishSelector et choisit une autre paroisse
    await page.locator('[data-testid="parish-selector-trigger"]').click()
    await page.locator('[data-testid="parish-option-saint-pierre"]').click()

    // Attend que le countdown se mette à jour
    await page.waitForFunction((initialText) => {
      const time = document.querySelector('time')
      return time && time.textContent !== initialText
    }, initial)

    const updated = await page.locator('time').textContent()
    expect(updated).not.toBe(initial)
  })

  test('a11y : pas de violation axe sur le bloc', async ({ page }) => {
    await page.goto('/')
    const axe = new AxeBuilder({ page }).include('header')
    const results = await axe.analyze()
    expect(results.violations).toHaveLength(0)
  })
})
