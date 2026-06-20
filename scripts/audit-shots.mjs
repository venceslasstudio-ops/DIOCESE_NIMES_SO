import { chromium } from '@playwright/test'
const routes = [
  '/',
  '/prier',
  '/prier/homelies',
  '/prier/intentions',
  '/paroisses',
  '/paroisses/bethleem',
  '/communaute',
  '/communaute/calendrier',
  '/communaute/groupes',
  '/communaute/benevolat',
  '/annonces',
  '/vie-paroisse',
  '/equipe',
  '/dons',
  '/demarches',
  '/veille-obseques',
  '/recherche',
  '/connexion',
  '/newsletter',
  '/mentions-legales',
]
const browser = await chromium.launch()
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  locale: 'fr-FR',
})
const page = await ctx.newPage()
for (const r of routes) {
  const n = r === '/' ? 'home' : r.replace(/\//g, '-').replace(/^-/, '')
  try {
    await page.goto('http://localhost:3000' + r, { waitUntil: 'load', timeout: 90000 })
    await page.waitForTimeout(1500)
    await page.screenshot({ path: `/tmp/audit/${n}.png`, fullPage: true })
    console.log(n)
  } catch (e) {
    console.error(n, e.message.slice(0, 80))
  }
}
await browser.close()
