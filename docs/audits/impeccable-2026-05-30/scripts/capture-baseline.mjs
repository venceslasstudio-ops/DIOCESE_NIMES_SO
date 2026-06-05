import { chromium } from '../../../../node_modules/.pnpm/playwright@1.59.1/node_modules/playwright/index.mjs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(__dirname, '..', 'baseline')
fs.mkdirSync(outDir, { recursive: true })

const BASE = 'http://localhost:3000'

// Public routes (no auth required) — focus of the iteration
const routes = [
  { slug: 'home', path: '/' },
  { slug: 'prier', path: '/prier' },
  { slug: 'prier-homelies', path: '/prier/homelies' },
  { slug: 'prier-intentions', path: '/prier/intentions' },
  { slug: 'communaute', path: '/communaute' },
  { slug: 'communaute-annonces', path: '/communaute/annonces' },
  { slug: 'communaute-annonces-publier', path: '/communaute/annonces/publier' },
  { slug: 'communaute-calendrier', path: '/communaute/calendrier' },
  { slug: 'communaute-benevolat', path: '/communaute/benevolat' },
  { slug: 'communaute-groupes', path: '/communaute/groupes' },
  { slug: 'annonces', path: '/annonces' },
  { slug: 'demarches', path: '/demarches' },
  { slug: 'dons', path: '/dons' },
  { slug: 'equipe', path: '/equipe' },
  { slug: 'newsletter', path: '/newsletter' },
  { slug: 'newsletter-confirmation-reussie', path: '/newsletter/confirmation-reussie' },
  { slug: 'notifications', path: '/notifications' },
  { slug: 'offline', path: '/offline' },
  { slug: 'onboarding', path: '/onboarding' },
  { slug: 'parametres', path: '/parametres' },
  { slug: 'recherche', path: '/recherche' },
  { slug: 'veille-obseques', path: '/veille-obseques' },
  { slug: 'vie-paroisse', path: '/vie-paroisse' },
  { slug: 'connexion', path: '/connexion' },
  { slug: 'cgu', path: '/cgu' },
  { slug: 'mentions-legales', path: '/mentions-legales' },
  { slug: 'politique-de-confidentialite', path: '/politique-de-confidentialite' },
]

// Pre-warm: hit every route once with fetch so Next compiles them, then screenshot
console.log('Warming up routes (Next dev needs to compile)…')
for (const r of routes) {
  process.stdout.write(`  warm ${r.path}…`)
  try {
    const t0 = Date.now()
    const res = await fetch(`${BASE}${r.path}`, { redirect: 'follow' })
    console.log(` ${res.status} (${Date.now() - t0}ms)`)
  } catch (e) {
    console.log(` FAIL ${e.message}`)
  }
}

const browser = await chromium.launch()
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
})

const report = []

for (const r of routes) {
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`)
  })
  let status = '?'
  let finalUrl = ''
  try {
    const resp = await page.goto(`${BASE}${r.path}`, {
      waitUntil: 'domcontentloaded',
      timeout: 60_000,
    })
    status = resp ? resp.status() : 'no-resp'
    finalUrl = page.url()
    // Wait for layout & webfonts; also stops in-flight skeletons
    await page.waitForLoadState('load', { timeout: 30_000 }).catch(() => {})
    await page.evaluate(() => document.fonts?.ready).catch(() => {})
    await page.waitForTimeout(1500)
    await page.screenshot({
      path: path.join(outDir, `${r.slug}.png`),
      fullPage: true,
    })
    console.log(`✓ ${r.slug} (${status}) → ${finalUrl.replace(BASE, '')}`)
  } catch (e) {
    console.log(`✗ ${r.slug} ERR: ${e.message.split('\n')[0]}`)
    errors.push(e.message)
    // Try a fallback screenshot of whatever rendered
    try {
      await page.screenshot({
        path: path.join(outDir, `${r.slug}.png`),
        fullPage: false,
      })
    } catch {}
  }
  report.push({
    slug: r.slug,
    path: r.path,
    status,
    finalUrl: finalUrl.replace(BASE, ''),
    errors: errors.slice(0, 5),
  })
  await page.close()
}

fs.writeFileSync(path.join(outDir, '_report.json'), JSON.stringify(report, null, 2))
await browser.close()
console.log(
  `\ndone. ${routes.length} routes captured. Report: ${path.join(outDir, '_report.json')}`,
)
