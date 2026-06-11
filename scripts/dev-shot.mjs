// Usage: node /tmp/shot.mjs <path> <name> [mobile|desktop|both] [fullpage]
import { chromium } from '@playwright/test'
const [, , route = '/', name = 'shot', mode = 'both', full = ''] = process.argv
const fullPage = full === 'fullpage'
const browser = await chromium.launch()
const targets = []
if (mode === 'both' || mode === 'mobile') targets.push({ w: 390, h: 844, suffix: 'mobile' })
if (mode === 'both' || mode === 'desktop') targets.push({ w: 1440, h: 900, suffix: 'desktop' })
for (const t of targets) {
  const ctx = await browser.newContext({
    viewport: { width: t.w, height: t.h },
    deviceScaleFactor: 1,
    locale: 'fr-FR',
  })
  const page = await ctx.newPage()
  await page
    .goto('http://localhost:3010' + route, { waitUntil: 'load', timeout: 90000 })
    .catch((e) => console.error('goto:', e.message))
  await page.waitForTimeout(2500)
  await page.screenshot({ path: `/tmp/shots/${name}-${t.suffix}.png`, fullPage })
  console.log(`/tmp/shots/${name}-${t.suffix}.png`)
  await ctx.close()
}
await browser.close()
