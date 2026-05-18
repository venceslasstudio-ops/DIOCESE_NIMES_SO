/**
 * Smoke test : la webapp doit se charger sans erreur JS de first-party
 * sur Mobile Safari. Gardefou contre les régressions du genre
 * "Une erreur est survenue" reportées par les utilisateurs iPhone.
 */
import { test, expect } from '@playwright/test'

test('webapp se charge sans erreur first-party sur Mobile Safari', async ({ page }) => {
  const errors: string[] = []

  page.on('pageerror', (err) => {
    const stack = err.stack ?? ''
    // Ignore les erreurs venant d'iframes / scripts tiers (aelf.org, etc.)
    if (/aelf\.org|googletagmanager|google-analytics|cloudflareinsights/.test(stack)) {
      return
    }
    errors.push(`${err.name}: ${err.message}\n${stack}`)
  })

  const routes = ['/', '/prier', '/communaute', '/notifications', '/parametres', '/connexion']
  for (const route of routes) {
    await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 15_000 })
    await page.waitForTimeout(800)
    const hasErrorBoundary = await page.evaluate(() =>
      document.body.innerText.includes('Une erreur est survenue'),
    )
    expect(hasErrorBoundary, `Error boundary triggered on ${route}`).toBe(false)
  }

  expect(errors, `Page errors: ${errors.join('\n---\n')}`).toEqual([])
})
