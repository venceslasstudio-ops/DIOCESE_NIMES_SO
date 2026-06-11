// Screenshot authentifié — utilise l'endpoint dev /api/dev/login-as-role
// Usage: node scripts/dev-shot-auth.mjs <route> <name> [mobile|desktop|both] [role]
import { chromium } from '@playwright/test'
const [, , route = '/', name = 'shot', mode = 'mobile', role = 'utilisateur-verifie'] = process.argv
const BASE = 'http://localhost:3000'
const browser = await chromium.launch()
const targets = []
if (mode === 'both' || mode === 'mobile') targets.push({ w: 390, h: 844, suffix: 'mobile' })
if (mode === 'both' || mode === 'desktop') targets.push({ w: 1440, h: 900, suffix: 'desktop' })
for (const t of targets) {
  const ctx = await browser.newContext({
    viewport: { width: t.w, height: t.h },
    deviceScaleFactor: 1,
    locale: 'fr-FR',
    baseURL: BASE,
  })
  const page = await ctx.newPage()
  const resp = await page.request.post(`${BASE}/api/dev/login-as-role`, {
    data: { role },
    timeout: 15000,
  })
  if (!resp.ok()) console.error('login failed', resp.status())
  const setCookies = resp.headersArray().filter((h) => h.name.toLowerCase() === 'set-cookie')
  const cookies = []
  for (const h of setCookies) {
    const [first] = h.value.split(';')
    const eq = first.indexOf('=')
    if (eq < 0) continue
    cookies.push({
      name: first.slice(0, eq).trim(),
      value: first.slice(eq + 1).trim(),
      domain: 'localhost',
      path: '/',
      expires: Math.floor(Date.now() / 1000) + 3600,
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    })
  }
  if (cookies.length) await ctx.addCookies(cookies)
  await page.goto(BASE + route, { waitUntil: 'load', timeout: 90000 })
  await page.waitForTimeout(2200)
  await page.screenshot({ path: `/tmp/shots/${name}-${t.suffix}.png` })
  console.log(`/tmp/shots/${name}-${t.suffix}.png`)
  await ctx.close()
}
await browser.close()
