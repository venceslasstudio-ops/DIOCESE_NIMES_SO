import { test, expect } from '@playwright/test'
// lint-clock: no freezeAt needed (SEO metadata is not time-dependent)

const PUBLIC_ROUTES = [
  '/',
  '/communaute/calendrier',
  '/vie-paroisse',
  '/prier',
  '/annonces',
  '/prier/homelies',
  '/communaute',
  '/demarches',
  '/paroisses/bethleem',
  '/equipe',
]

test.describe('SEO crawl', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`JSON-LD is valid on ${route}`, async ({ page }) => {
      await page.goto(route)
      const scripts = await page.locator('script[type="application/ld+json"]').all()
      for (const script of scripts) {
        const raw = await script.textContent()
        expect(() => JSON.parse(raw!)).not.toThrow()
      }
    })

    test(`canonical link present on ${route}`, async ({ page }) => {
      await page.goto(route)
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      expect(canonical).toBeTruthy()
    })

    test(`og:image present on ${route}`, async ({ page }) => {
      await page.goto(route)
      const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content')
      expect(ogImage).toBeTruthy()
    })
  }
})
