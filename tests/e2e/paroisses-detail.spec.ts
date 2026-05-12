import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const PAROISSES = [
  { slug: 'bethleem', nom: 'Bethléem' },
  { slug: 'notre-dame-des-enfants', nom: 'Notre-Dame des Enfants' },
  { slug: 'caissargues', nom: 'Caissargues' },
  { slug: 'saint-pierre', nom: 'Saint-Pierre' },
  { slug: 'saint-cesaire', nom: 'Saint-Césaire' },
]

for (const { slug, nom } of PAROISSES) {
  test.describe(`Paroisse ${nom}`, () => {
    test('page loads with title and key sections (desktop)', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      const response = await page.goto(`/paroisses/${slug}`)
      expect(response?.status()).toBe(200)

      await expect(page.locator('h1')).toContainText(nom)
      await expect(page.getByRole('heading', { name: /Horaires/i })).toBeVisible()
      await expect(page.getByRole('heading', { name: /Identité/i })).toBeVisible()
      await expect(page.getByRole('heading', { name: /Annonces récentes/i })).toBeVisible()
      await expect(page.getByRole('heading', { name: /Événements à venir/i })).toBeVisible()
    })

    test('page loads with title and key sections (mobile)', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 })
      const response = await page.goto(`/paroisses/${slug}`)
      expect(response?.status()).toBe(200)

      await expect(page.locator('h1')).toContainText(nom)
    })

    test('season toggle works when both seasons available', async ({ page }) => {
      await page.goto(`/paroisses/${slug}`)
      const eteTab = page.getByRole('tab', { name: /Été/i })
      const hiverTab = page.getByRole('tab', { name: /Hiver/i })

      // Some parishes may only have one season
      const hasBoth = await eteTab.isVisible().catch(() => false)
      if (hasBoth) {
        await eteTab.click()
        await expect(eteTab).toHaveAttribute('aria-selected', 'true')
        await hiverTab.click()
        await expect(hiverTab).toHaveAttribute('aria-selected', 'true')
      }
    })

    test('itinerary link opens maps', async ({ page }) => {
      await page.goto(`/paroisses/${slug}`)
      const mapLink = page.getByRole('link', {
        name: new RegExp(`Itinéraire vers ${nom.replace(/[-\s]/g, '[-\\s]')}`, 'i'),
      })

      const hasMap = await mapLink.isVisible().catch(() => false)
      if (hasMap) {
        const href = await mapLink.getAttribute('href')
        expect(href).toContain('google.com/maps/dir')
      }
    })
  })
}

test.describe('Paroisse 404', () => {
  test('returns 404 for unknown slug', async ({ page }) => {
    const response = await page.goto('/paroisses/unknown-parish')
    expect(response?.status()).toBe(404)
    await expect(page.getByText('Paroisse introuvable')).toBeVisible()
  })
})

test.describe('Paroisse accessibility', () => {
  test('axe AAA check on Bethléem (desktop)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/paroisses/bethleem')
    await page.waitForSelector('main')

    const accessibilityScanResults = await new AxeBuilder({ page }).withTags(['wcag2aaa']).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })

  test('axe AAA check on Bethléem (mobile)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/paroisses/bethleem')
    await page.waitForSelector('main')

    const accessibilityScanResults = await new AxeBuilder({ page }).withTags(['wcag2aaa']).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })
})
