import { chromium } from '../../../../node_modules/.pnpm/playwright@1.59.1/node_modules/playwright/index.mjs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(__dirname, '..', 'after-step-5a-tokens')

const routes = [
  { url: 'http://localhost:3000/connexion', out: 'connexion.png' },
  { url: 'http://localhost:3000/recherche', out: 'recherche-idle.png' },
  { url: 'http://localhost:3000/recherche?q=mar', out: 'recherche-results.png' },
  { url: 'http://localhost:3000/newsletter', out: 'newsletter.png' },
  {
    url: 'http://localhost:3000/newsletter/confirmation-reussie',
    out: 'newsletter-confirmation.png',
  },
  { url: 'http://localhost:3000/newsletter/deja-inscrit', out: 'newsletter-deja-inscrit.png' },
  { url: 'http://localhost:3000/newsletter/desabonne', out: 'newsletter-desabonne.png' },
  { url: 'http://localhost:3000/newsletter/lien-invalide', out: 'newsletter-lien-invalide.png' },
  { url: 'http://localhost:3000/cgu', out: 'cgu.png' },
  { url: 'http://localhost:3000/mentions-legales', out: 'mentions-legales.png' },
  { url: 'http://localhost:3000/politique-de-confidentialite', out: 'confidentialite.png' },
  { url: 'http://localhost:3000/offline', out: 'offline.png' },
  { url: 'http://localhost:3000/annonces', out: 'annonces-global.png' },
]

const browser = await chromium.launch()
const ctx = await browser.newContext({
  viewport: { width: 438, height: 892 },
  deviceScaleFactor: 2,
})

for (const r of routes) {
  try {
    const page = await ctx.newPage()
    await page.goto(r.url, { waitUntil: 'domcontentloaded', timeout: 60000 })
    await page.waitForTimeout(2500)
    await page.screenshot({
      path: path.join(OUT, r.out),
      fullPage: true,
    })
    console.log(`✓ ${r.out}`)
    await page.close()
  } catch (e) {
    console.log(`✗ ${r.out} : ${e.message}`)
  }
}

await browser.close()
console.log('done')
