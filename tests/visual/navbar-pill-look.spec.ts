/**
 * Visual iteration harness for the navbar liquid-glass pill.
 * Run: BASE_URL=http://localhost:3000 pnpm exec playwright test \
 *      tests/visual/navbar-pill-look.spec.ts --config=playwright.visual.config.ts
 *
 * Captures the navbar on /, /prier (active tab), and /connexion (no match)
 * on both Mobile Safari and Pixel 7 profiles. Screenshots go to
 * tests/visual/__snapshots__/navbar-pill-look/.
 */
import { test } from '@playwright/test'

const routes = [
  { path: '/', name: 'accueil' },
  { path: '/prier', name: 'prier' },
  { path: '/connexion', name: 'connexion' },
]

for (const route of routes) {
  test(`navbar look — ${route.name}`, async ({ page }, info) => {
    await page.goto(route.path)
    await page.waitForTimeout(1500) // let springs settle + ambient shimmer warm up
    const nav = page.locator('nav#main-nav')
    await nav.scrollIntoViewIfNeeded()
    const projectName = info.project.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()
    await nav.screenshot({
      path: `tests/visual/__navbar-look/${route.name}-${projectName}.png`,
      animations: 'allow',
    })
  })
}
