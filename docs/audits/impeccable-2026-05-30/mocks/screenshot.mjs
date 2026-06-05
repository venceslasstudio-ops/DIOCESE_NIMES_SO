import { chromium } from '../../../../node_modules/.pnpm/playwright@1.59.1/node_modules/playwright/index.mjs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const mocks = [
  { file: 'direction-1-recueilli.html', out: 'direction-1-recueilli.png' },
  { file: 'direction-2-lumineux.html', out: 'direction-2-lumineux.png' },
  { file: 'direction-3-sobre.html', out: 'direction-3-sobre.png' },
  { file: 'direction-4-moderne.html', out: 'direction-4-moderne.png' },
]

const browser = await chromium.launch()
const ctx = await browser.newContext({
  viewport: { width: 438, height: 892 },
  deviceScaleFactor: 2,
})

for (const m of mocks) {
  const page = await ctx.newPage()
  const url = `file://${path.join(__dirname, m.file)}`
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(800) // let webfonts paint
  await page.screenshot({
    path: path.join(__dirname, m.out),
    fullPage: false,
  })
  console.log(`✓ ${m.out}`)
  await page.close()
}

await browser.close()
console.log('done')
