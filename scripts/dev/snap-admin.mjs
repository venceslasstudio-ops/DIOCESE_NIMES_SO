// Login as super-admin via dev-bypass, then capture /admin.
import { chromium } from '@playwright/test'
import path from 'node:path'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:3010'
const OUT = path.resolve(process.cwd(), 'tests/visual/__mindful-iter')
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ headless: true })
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
  colorScheme: 'light',
  reducedMotion: 'reduce',
})

const loginResp = await ctx.request.post(`${BASE}/api/dev/login-as-role`, {
  data: { role: 'super-admin' },
  headers: { 'content-type': 'application/json' },
})
console.log(`Login super-admin → HTTP ${loginResp.status()}`)
if (loginResp.status() !== 200) {
  console.error(await loginResp.text())
  process.exit(1)
}

ctx.setDefaultTimeout(45000)
ctx.setDefaultNavigationTimeout(60000)

const routes = [
  '/admin',
  '/admin/collections/utilisateurs',
  '/admin/collections/annonces',
  '/admin/collections/homelies',
  '/admin/collections/evenements',
  '/admin/collections/paroisses',
]
for (const route of routes) {
  const safe = route.replace(/[/?#&%]/g, '_').replace(/^_/, 'root') || 'root'
  const file = path.join(OUT, `admin-${safe}.png`)
  try {
    const page = await ctx.newPage()
    page.on('pageerror', (err) => console.warn(`  page-error[${route}]`, err.message))
    const resp = await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' })
    await page.waitForLoadState('networkidle', { timeout: 25000 }).catch(() => {})
    await page.waitForTimeout(1500)
    const status = resp?.status() ?? 0
    const title = await page.title()
    await page.screenshot({ path: file, fullPage: false })
    console.log(`  ✓ ${route} → ${status} → "${title}"`)
    await page.close()
  } catch (err) {
    console.error(`  ✗ ${route} → ${err.message}`)
  }
}

await ctx.close()
await browser.close()
