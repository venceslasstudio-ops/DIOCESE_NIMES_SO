// Quick screenshot capture for visual control during the redesign.
// Usage: BASE_URL=http://localhost:3010 node scripts/dev/snap.mjs [route1 route2 ...]
import { chromium } from '@playwright/test'
import path from 'node:path'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:3010'
const routes = process.argv.slice(2)
const VP = (process.env.VP ?? 'desktop').toLowerCase()
const OUT = path.resolve(process.cwd(), 'tests/visual/__mindful-iter')
mkdirSync(OUT, { recursive: true })

const viewports = {
  desktop: { width: 1280, height: 800, deviceScaleFactor: 1 },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  tablet: { width: 1024, height: 768, deviceScaleFactor: 1 },
}

const targets =
  routes.length > 0
    ? routes
    : [
        '/',
        '/prier',
        '/prier/homelies',
        '/prier/intentions',
        '/communaute',
        '/communaute/calendrier',
        '/communaute/groupes',
        '/communaute/annonces',
        '/communaute/benevolat',
        '/notifications',
        '/parametres',
        '/dons',
        '/connexion',
        '/annonces',
        '/demarches',
        '/equipe',
        '/vie-paroisse',
      ]

const browser = await chromium.launch({ headless: true })
const ctx = await browser.newContext({
  viewport: viewports[VP] ?? viewports.desktop,
  colorScheme: 'light',
  reducedMotion: 'reduce',
  userAgent:
    VP === 'mobile'
      ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari/604.1'
      : undefined,
})
ctx.setDefaultTimeout(20000)
ctx.setDefaultNavigationTimeout(45000)

const failures = []
for (const route of targets) {
  const url = `${BASE}${route}`
  const safe = route.replace(/[/?#&%]/g, '_').replace(/^_/, 'root') || 'root'
  const file = path.join(OUT, `${VP}-${safe}.png`)
  try {
    const page = await ctx.newPage()
    page.on('pageerror', (err) => console.warn(`  page-error[${route}]`, err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.warn(`  console-error[${route}]`, msg.text().slice(0, 200))
      }
    })
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
    await page.waitForTimeout(800)
    const status = resp?.status() ?? 0
    await page.screenshot({ path: file, fullPage: false })
    console.log(`  ✓ ${VP} ${route} → ${status} → ${file}`)
    await page.close()
    if (status >= 400) failures.push({ route, status })
  } catch (err) {
    console.error(`  ✗ ${VP} ${route} → ${err.message}`)
    failures.push({ route, error: err.message })
  }
}

await ctx.close()
await browser.close()
if (failures.length) {
  console.error('\nFailures:', failures)
  process.exitCode = 1
}
