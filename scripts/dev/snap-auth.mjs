// Authenticated capture: login via dev-auth bypass, then screenshot routes.
// Usage: BASE_URL=http://localhost:3010 ROLE=utilisateur-verifie node scripts/dev/snap-auth.mjs [routes...]
import { chromium } from '@playwright/test'
import path from 'node:path'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:3010'
const ROLE = process.env.ROLE ?? 'utilisateur-verifie'
const VP = (process.env.VP ?? 'desktop').toLowerCase()
const OUT = path.resolve(process.cwd(), 'tests/visual/__mindful-iter')
mkdirSync(OUT, { recursive: true })

const viewports = {
  desktop: { width: 1280, height: 800, deviceScaleFactor: 1 },
  mobile: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}

const routes =
  process.argv.slice(2).length > 0
    ? process.argv.slice(2)
    : [
        '/parametres',
        '/parametres/profil',
        '/parametres/apparence',
        '/parametres/notifications',
        '/parametres/calendriers',
        '/parametres/confidentialite',
        '/parametres/compte',
        '/notifications',
        '/messagerie',
      ]

const browser = await chromium.launch({ headless: true })
const ctx = await browser.newContext({
  viewport: viewports[VP] ?? viewports.desktop,
  colorScheme: 'light',
  reducedMotion: 'reduce',
})

// 1) Login via dev-auth bypass
const loginResp = await ctx.request.post(`${BASE}/api/dev/login-as-role`, {
  data: { role: ROLE },
  headers: { 'content-type': 'application/json' },
})
const loginStatus = loginResp.status()
const loginBody = await loginResp.text()
console.log(`Login as ${ROLE} → HTTP ${loginStatus}`)
if (loginStatus !== 200) {
  console.error('Login failed:', loginBody.slice(0, 400))
  await ctx.close()
  await browser.close()
  process.exit(1)
}

ctx.setDefaultTimeout(20000)
ctx.setDefaultNavigationTimeout(45000)

const failures = []
for (const route of routes) {
  const url = `${BASE}${route}`
  const safe = route.replace(/[/?#&%]/g, '_').replace(/^_/, 'root') || 'root'
  const file = path.join(OUT, `auth-${ROLE}-${VP}-${safe}.png`)
  try {
    const page = await ctx.newPage()
    page.on('pageerror', (err) => console.warn(`  page-error[${route}]`, err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.warn(`  console-error[${route}]`, msg.text().slice(0, 180))
      }
    })
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
    await page.waitForTimeout(800)
    const status = resp?.status() ?? 0
    await page.screenshot({ path: file, fullPage: false })
    console.log(`  ✓ auth ${ROLE} ${VP} ${route} → ${status} → ${file}`)
    await page.close()
    if (status >= 400) failures.push({ route, status })
  } catch (err) {
    console.error(`  ✗ auth ${ROLE} ${VP} ${route} → ${err.message}`)
    failures.push({ route, error: err.message })
  }
}

await ctx.close()
await browser.close()
if (failures.length) {
  console.error('\nFailures:', failures)
  process.exitCode = 1
}
