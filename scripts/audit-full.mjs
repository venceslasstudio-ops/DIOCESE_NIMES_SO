// Capture exhaustive des deux espaces (paroissien + contributeur), mobile + desktop ciblé.
// Usage: node scripts/audit-full.mjs
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'

const BASE = 'http://localhost:3000'
const OUT = '/tmp/audit'

// role: null = public ; sinon login-as-role
// d = capturer aussi en desktop 1440
const ROUTES = [
  // --- ESPACE PAROISSIEN (public + perso) ---
  { p: '/', n: 'p-home', role: 'utilisateur-verifie', d: true },
  { p: '/prier', n: 'p-prier-hub', role: 'utilisateur-verifie', d: true },
  { p: '/prier/homelies', n: 'p-homelies-liste', role: null },
  { p: '/prier/intentions', n: 'p-intentions', role: 'utilisateur-verifie' },
  { p: '/paroisses', n: 'p-paroisses-liste', role: null },
  { p: '/paroisses/bethleem', n: 'p-paroisse-detail', role: null, d: true },
  { p: '/communaute', n: 'p-communaute-hub', role: 'utilisateur-verifie', d: true },
  { p: '/communaute/calendrier', n: 'p-calendrier', role: 'utilisateur-verifie', d: true },
  { p: '/communaute/groupes', n: 'p-groupes', role: null },
  { p: '/communaute/benevolat', n: 'p-benevolat', role: null },
  { p: '/annonces', n: 'p-annonces-liste', role: 'utilisateur-verifie', d: true },
  { p: '/communaute/annonces/publier', n: 'p-annonce-publier', role: 'utilisateur-verifie' },
  { p: '/vie-paroisse', n: 'p-vie-paroisse', role: null },
  { p: '/equipe', n: 'p-equipe', role: null },
  { p: '/dons', n: 'p-dons', role: null, d: true },
  { p: '/demarches', n: 'p-demarches', role: null },
  { p: '/veille-obseques', n: 'p-veille-obseques', role: null },
  { p: '/recherche', n: 'p-recherche', role: null },
  { p: '/connexion', n: 'p-connexion', role: null, d: true },
  { p: '/newsletter', n: 'p-newsletter', role: null },
  { p: '/onboarding', n: 'p-onboarding', role: null },
  { p: '/notifications', n: 'p-notifications', role: 'utilisateur-verifie' },
  { p: '/messagerie', n: 'p-messagerie', role: 'utilisateur-verifie' },
  { p: '/parametres', n: 'p-parametres', role: 'utilisateur-verifie', d: true },
  { p: '/parametres/profil', n: 'p-param-profil', role: 'utilisateur-verifie' },
  { p: '/parametres/apparence', n: 'p-param-apparence', role: 'utilisateur-verifie' },
  { p: '/parametres/notifications', n: 'p-param-notifs', role: 'utilisateur-verifie' },
  { p: '/parametres/confidentialite', n: 'p-param-confid', role: 'utilisateur-verifie' },
  { p: '/parametres/compte', n: 'p-param-compte', role: 'utilisateur-verifie' },
  { p: '/mentions-legales', n: 'p-mentions', role: null },

  // --- ESPACE CONTRIBUTEUR (/c) ---
  { p: '/c', n: 'c-dashboard', role: 'contributeur', d: true },
  { p: '/c/publier', n: 'c-publier', role: 'contributeur', d: true },
  { p: '/c/annonces', n: 'c-annonces', role: 'contributeur', d: true },
  { p: '/c/annonces/nouvelle', n: 'c-annonce-nouvelle', role: 'contributeur', d: true },
  { p: '/c/evenements', n: 'c-evenements', role: 'contributeur' },
  { p: '/c/evenements/nouveau', n: 'c-evenement-nouveau', role: 'contributeur', d: true },
  { p: '/c/evenements/liste', n: 'c-evenements-liste', role: 'contributeur' },
  { p: '/c/missions', n: 'c-missions', role: 'contributeur' },
  { p: '/c/homelies', n: 'c-homelies', role: 'pretre' },
  { p: '/c/intentions', n: 'c-intentions', role: 'contributeur' },
  { p: '/c/groupes', n: 'c-groupes', role: 'contributeur' },
  { p: '/c/feuille', n: 'c-feuille', role: 'contributeur' },
  { p: '/c/vie-paroisse', n: 'c-vie-paroisse', role: 'contributeur' },
  { p: '/c/vie-paroisse/nouveau', n: 'c-vie-paroisse-nouveau', role: 'contributeur' },
  { p: '/c/moderation', n: 'c-moderation', role: 'moderateur', d: true },
  { p: '/c/moderation/audit', n: 'c-moderation-audit', role: 'moderateur' },
  { p: '/c/moderation/suspendus', n: 'c-moderation-suspendus', role: 'moderateur' },
  { p: '/c/newsletter', n: 'c-newsletter', role: 'contributeur' },
  { p: '/c/notifications', n: 'c-notifications', role: 'contributeur' },
  { p: '/c/alertes', n: 'c-alertes', role: 'contributeur' },
  { p: '/c/contenu', n: 'c-contenu', role: 'contributeur' },
  { p: '/c/equipe', n: 'c-equipe', role: 'contributeur' },
  { p: '/c/profil', n: 'c-profil', role: 'contributeur' },
  { p: '/c/parametres', n: 'c-parametres', role: 'contributeur' },
  { p: '/c/plus', n: 'c-plus', role: 'contributeur' },
  { p: '/c/connexion', n: 'c-connexion', role: null },
]

const browser = await chromium.launch()
const cookieCache = {}

async function getCookies(role) {
  if (!role) return []
  if (cookieCache[role]) return cookieCache[role]
  const ctx = await browser.newContext({ baseURL: BASE })
  const page = await ctx.newPage()
  const resp = await page.request.post(`${BASE}/api/dev/login-as-role`, {
    data: { role },
    timeout: 20000,
  })
  const cookies = []
  if (resp.ok()) {
    for (const h of resp.headersArray().filter((h) => h.name.toLowerCase() === 'set-cookie')) {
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
  } else {
    console.error('login failed', role, resp.status())
  }
  await ctx.close()
  cookieCache[role] = cookies
  return cookies
}

let ok = 0,
  fail = 0
for (const r of ROUTES) {
  const cookies = await getCookies(r.role)
  const viewports = [{ w: 390, h: 844, s: 'm' }]
  if (r.d) viewports.push({ w: 1440, h: 900, s: 'd' })
  for (const v of viewports) {
    const outPath = `${OUT}/${r.n}-${v.s}.png`
    if (existsSync(outPath)) {
      ok++
      continue
    }
    const ctx = await browser.newContext({
      viewport: { width: v.w, height: v.h },
      deviceScaleFactor: 1,
      locale: 'fr-FR',
      baseURL: BASE,
    })
    if (cookies.length) await ctx.addCookies(cookies)
    const page = await ctx.newPage()
    try {
      await page.goto(BASE + r.p, { waitUntil: 'load', timeout: 40000 })
      await page.waitForTimeout(1200)
      await page.screenshot({ path: outPath, fullPage: true })
      ok++
      console.log('OK', r.n, v.s)
    } catch (e) {
      fail++
      console.error('FAIL', r.n, v.s, e.message.slice(0, 60))
    }
    await ctx.close()
  }
}
console.log(`\nDONE ok=${ok} fail=${fail}`)
await browser.close()
