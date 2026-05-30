import { chromium } from '../../../../node_modules/.pnpm/playwright@1.59.1/node_modules/playwright/index.mjs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const baseDir = path.join(__dirname, '..')
const outDir = path.join(baseDir, process.argv[2] ?? 'after-step-0')
fs.mkdirSync(outDir, { recursive: true })

const BASE = 'http://localhost:3000'
const routes = (process.argv[3] ?? 'home,prier,communaute,connexion,cgu').split(',').map((slug) => {
  const pathMap = {
    home: '/',
    prier: '/prier',
    communaute: '/communaute',
    'communaute-calendrier': '/communaute/calendrier',
    'communaute-annonces': '/communaute/annonces',
    'communaute-benevolat': '/communaute/benevolat',
    'communaute-groupes': '/communaute/groupes',
    'prier-homelies': '/prier/homelies',
    'prier-intentions': '/prier/intentions',
    annonces: '/annonces',
    dons: '/dons',
    demarches: '/demarches',
    equipe: '/equipe',
    newsletter: '/newsletter',
    offline: '/offline',
    'veille-obseques': '/veille-obseques',
    'vie-paroisse': '/vie-paroisse',
    recherche: '/recherche',
    connexion: '/connexion',
    cgu: '/cgu',
    'mentions-legales': '/mentions-legales',
    'politique-de-confidentialite': '/politique-de-confidentialite',
    'newsletter-confirmation-reussie': '/newsletter/confirmation-reussie',
    'newsletter-deja-inscrit': '/newsletter/deja-inscrit',
    'newsletter-desabonne': '/newsletter/desabonne',
    'newsletter-lien-invalide': '/newsletter/lien-invalide',
  }
  return { slug, path: pathMap[slug] ?? `/${slug}` }
})

console.log(`Warming up ${routes.length} routes...`)
for (const r of routes) {
  try {
    const t0 = Date.now()
    const res = await fetch(`${BASE}${r.path}`, { redirect: 'follow' })
    console.log(`  ${r.path} → ${res.status} (${Date.now() - t0}ms)`)
  } catch (e) {
    console.log(`  ${r.path} FAIL ${e.message}`)
  }
}

const browser = await chromium.launch()
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
})

for (const r of routes) {
  const page = await ctx.newPage()
  try {
    await page.goto(`${BASE}${r.path}`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
    await page.waitForLoadState('load', { timeout: 30_000 }).catch(() => {})
    await page.evaluate(() => document.fonts?.ready).catch(() => {})
    // Wait for navbar to hydrate (opacity 0 → 1) so the screenshot isn't
    // captured during the React mount transition. Connexion/onboarding hide
    // the navbar by route, so fall through to the timeout there.
    await page
      .waitForFunction(
        () => {
          const nav = document.querySelector('nav.navbar')
          if (!nav) return true // navbar intentionally absent on this route
          return getComputedStyle(nav).opacity === '1'
        },
        { timeout: 8_000 },
      )
      .catch(() => {})
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(outDir, `${r.slug}.png`), fullPage: true })
    console.log(`✓ ${r.slug}`)
  } catch (e) {
    console.log(`✗ ${r.slug} ${e.message.split('\n')[0]}`)
    try {
      await page.screenshot({ path: path.join(outDir, `${r.slug}.png`), fullPage: false })
    } catch {}
  }
  await page.close()
}
await browser.close()
console.log(`done. → ${outDir}`)
