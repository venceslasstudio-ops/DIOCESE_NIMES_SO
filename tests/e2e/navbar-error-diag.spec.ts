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

  // Tolère les redirects middleware (ex: /notifications → /communaute pour
  // visiteurs non-connectés) : on attend juste 'commit' et on continue.
  const routes = ['/', '/prier', '/communaute', '/connexion']
  for (const route of routes) {
    try {
      await page.goto(route, { waitUntil: 'commit', timeout: 15_000 })
    } catch {
      // navigation interrupted by redirect — laisse Playwright suivre
    }
    await page.waitForLoadState('domcontentloaded').catch(() => undefined)
    await page.waitForTimeout(800)
    const hasErrorBoundary = await page.evaluate(() =>
      document.body.innerText.includes('Une erreur est survenue'),
    )
    expect(hasErrorBoundary, `Error boundary triggered on ${route}`).toBe(false)
  }

  expect(errors, `Page errors: ${errors.join('\n---\n')}`).toEqual([])
})

test('webapp ne crash pas quand DeviceOrientationEvent est absent (iOS HTTP)', async ({ page }) => {
  // Simule un iOS Safari over HTTP où `window.DeviceOrientationEvent` est
  // tout simplement undefined. Sans guard, le motion tracker lance
  // ReferenceError au mount et le boundary attrape "Une erreur est survenue".
  await page.addInitScript(() => {
    Object.defineProperty(window, 'DeviceOrientationEvent', {
      value: undefined,
      configurable: true,
    })
  })

  const errors: string[] = []
  page.on('pageerror', (err) => {
    errors.push(`${err.name}: ${err.message}`)
  })

  await page.goto('/connexion', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1000)

  const hasErrorBoundary = await page.evaluate(() =>
    document.body.innerText.includes('Une erreur est survenue'),
  )
  expect(hasErrorBoundary).toBe(false)
  expect(errors.filter((e) => e.includes('DeviceOrientationEvent'))).toEqual([])
})
