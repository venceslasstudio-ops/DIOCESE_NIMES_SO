import { chromium } from '../../../../node_modules/.pnpm/playwright@1.59.1/node_modules/playwright/index.mjs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const baseDir = path.join(__dirname, '..')
const outDir = path.join(baseDir, process.argv[2] ?? 'after-agent-1-paroisses')
fs.mkdirSync(outDir, { recursive: true })

const BASE = 'http://localhost:3000'
const slugs = ['bethleem', 'notre-dame-des-enfants', 'caissargues', 'saint-pierre', 'saint-cesaire']

const browser = await chromium.launch()
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
})

for (const slug of slugs) {
  const page = await ctx.newPage()
  try {
    await page.goto(`${BASE}/?paroisse=${slug}`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
    await page.waitForLoadState('load', { timeout: 30_000 }).catch(() => {})
    await page.evaluate(() => document.fonts?.ready).catch(() => {})
    await page
      .waitForFunction(
        () => {
          const nav = document.querySelector('nav.navbar')
          if (!nav) return true
          return getComputedStyle(nav).opacity === '1'
        },
        { timeout: 8_000 },
      )
      .catch(() => {})
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(outDir, `home-${slug}.png`), fullPage: true })
    console.log(`✓ home-${slug}`)
  } catch (e) {
    console.log(`✗ home-${slug} ${e.message.split('\n')[0]}`)
  }
  await page.close()
}
await browser.close()
console.log(`done. → ${outDir}`)
