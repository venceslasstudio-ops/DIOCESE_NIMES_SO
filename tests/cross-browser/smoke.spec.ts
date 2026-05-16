/**
 * tests/cross-browser/smoke.spec.ts
 *
 * Smoke cross-browser pour les routes publiques de l'app.
 * S'exécute sur les projects chromium / firefox / webkit définis dans
 * playwright.cross-browser.config.ts.
 *
 * Usage : pnpm test:cross-browser
 *
 * Couvre :
 *   - GET / 200 + hero d'accueil ("Prochaine messe")
 *   - <main> + nav principale présents
 *   - GET /prier 200 + texte ("Lectures du jour" / saison liturgique)
 *   - GET /communaute 200 + 4 cartes destination
 *   - Console : aucune erreur critique au chargement
 *   - chromium : <canvas> WebGL OU fallback backdrop-filter
 *   - firefox/webkit : fallback backdrop-filter sur la nav
 *   - Sur toutes les routes : absence d'artefacts /design-canvas
 *     ([data-canvas-statusbar] ou heure factice "9:41")
 */
import { expect, test, type ConsoleMessage } from '@playwright/test'

// ── Patterns d'erreurs console à ignorer (bruit connu / non-bloquant) ──────
const IGNORED_CONSOLE_PATTERNS: readonly RegExp[] = [
  /BAILOUT_TO_CLIENT_SIDE_RENDERING/i,
  /sentry/i,
  /\[HMR\]|\[Fast Refresh\]|hot[- ]?reload/i,
  /manifest/i,
  /favicon/i,
  /webkit/i,
  // Erreurs réseau attendues en local (fetch annulé sur navigation, etc.)
  /net::ERR_ABORTED/i,
  /Failed to load resource/i,
  // Content Security Policy report-only (warnings non-bloquants signalés
  // par le navigateur pour l'iframe AELF + directive frame-ancestors).
  // Patterns multi-browser : Chrome ('Content Security Policy'), Firefox
  // ('Content-Security-Policy: (Report-Only policy)'), webkit (idem).
  /Content[\s-]?Security[\s-]?Policy/i,
  /violates the following report-only/i,
  /\(Report-Only policy\)/i,
  /frame-ancestors.*ignored when delivered in a report-only/i,
  /Framing '.*' violates the following/i,
]

function isIgnoredConsoleMessage(msg: ConsoleMessage): boolean {
  if (msg.type() !== 'error') return true
  const text = msg.text()
  return IGNORED_CONSOLE_PATTERNS.some((re) => re.test(text))
}

// ── Helper : collecter les erreurs console pendant la navigation ───────────
async function collectConsoleErrors(
  page: import('@playwright/test').Page,
  url: string,
): Promise<string[]> {
  const errors: string[] = []
  const handler = (msg: ConsoleMessage): void => {
    if (!isIgnoredConsoleMessage(msg)) {
      errors.push(`[${msg.type()}] ${msg.text()}`)
    }
  }
  page.on('console', handler)
  try {
    const res = await page.goto(url, { waitUntil: 'load' })
    expect(res?.status(), `${url} doit répondre 2xx/3xx`).toBeLessThan(400)
    // Laisser quelques ms aux scripts d'hydratation pour cracher leurs erreurs.
    await page.waitForLoadState('domcontentloaded')
  } finally {
    page.off('console', handler)
  }
  return errors
}

// ── 1. GET / — hero accueil ────────────────────────────────────────────────
test.describe('Smoke — Accueil /', () => {
  test('200 + hero "Prochaine messe" + <main> + nav principale', async ({ page }) => {
    const errors = await collectConsoleErrors(page, '/')

    // Hero : pas d'attribut data-component sur HomeHero — fallback texte.
    const hero = page.getByText('Prochaine messe', { exact: false }).first()
    await expect(hero).toBeVisible({ timeout: 10_000 })

    // Layout fondamental
    await expect(page.locator('main, [id="main-content"]').first()).toBeVisible()
    await expect(page.locator('nav[aria-label="Navigation principale"]')).toBeVisible()

    expect(errors, `Erreurs console au chargement /:\n${errors.join('\n')}`).toEqual([])
  })

  test('aucun artefact /design-canvas (statusbar fictive, heure 9:41)', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' })
    await expect(page.locator('[data-canvas-statusbar]')).toHaveCount(0)
    // L'heure factice "9:41" du design canvas ne doit jamais apparaître ailleurs.
    const bodyText = await page.locator('body').innerText()
    expect(bodyText).not.toMatch(/(^|\s)9:41(\s|$)/)
  })
})

// ── 2. GET /prier — lectures du jour ───────────────────────────────────────
test.describe('Smoke — /prier', () => {
  test('200 + texte saison liturgique ou "Lectures du jour"', async ({ page }) => {
    const errors = await collectConsoleErrors(page, '/prier')

    // Hero contient toujours soit un nom de saison (Avent/Carême/Pâques/...) soit un fallback texte.
    const seasonRegex =
      /(Lectures du jour|Avent|No[eë]l|Car[eê]me|P[âa]ques|Temps ordinaire|Ordinaire)/i
    await expect(page.getByText(seasonRegex).first()).toBeVisible({ timeout: 10_000 })

    expect(errors, `Erreurs console au chargement /prier:\n${errors.join('\n')}`).toEqual([])
  })

  test('aucun artefact /design-canvas', async ({ page }) => {
    await page.goto('/prier', { waitUntil: 'load' })
    await expect(page.locator('[data-canvas-statusbar]')).toHaveCount(0)
  })
})

// ── 3. GET /communaute — 4 cartes destination ──────────────────────────────
test.describe('Smoke — /communaute', () => {
  const DESTINATIONS = [
    '/communaute/calendrier',
    '/communaute/groupes',
    '/communaute/benevolat',
    '/communaute/annonces',
  ] as const

  test('200 + 4 cartes destination', async ({ page }) => {
    const errors = await collectConsoleErrors(page, '/communaute')

    for (const href of DESTINATIONS) {
      await expect(
        page.locator(`a[href="${href}"]`).first(),
        `Carte vers ${href} doit être présente`,
      ).toBeVisible({ timeout: 10_000 })
    }

    expect(errors, `Erreurs console au chargement /communaute:\n${errors.join('\n')}`).toEqual([])
  })

  test('aucun artefact /design-canvas', async ({ page }) => {
    await page.goto('/communaute', { waitUntil: 'load' })
    await expect(page.locator('[data-canvas-statusbar]')).toHaveCount(0)
  })
})

// ── 4. Navbar : WebGL (chromium) OU backdrop-filter CSS ───────────────────
test.describe('Smoke — Navbar Liquid Glass', () => {
  test('chromium : <canvas> WebGL OU fallback backdrop-filter présent', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Test ciblé chromium uniquement')

    await page.goto('/', { waitUntil: 'load' })
    const nav = page.locator('nav[aria-label="Navigation principale"]')
    await expect(nav).toBeVisible()

    const hasCanvas = (await nav.locator('canvas').count()) > 0
    const backdrop = await nav.evaluate((el) => {
      const cs = window.getComputedStyle(el)
      const std = cs.backdropFilter
      const webkit = (cs as CSSStyleDeclaration & { webkitBackdropFilter?: string })
        .webkitBackdropFilter
      return std !== '' ? std : (webkit ?? '')
    })
    const hasBackdrop = typeof backdrop === 'string' && backdrop.length > 0 && backdrop !== 'none'

    expect(
      hasCanvas || hasBackdrop,
      `Navbar doit avoir un <canvas> WebGL ou un backdrop-filter CSS (canvas=${String(hasCanvas)}, backdrop=${backdrop || 'none'})`,
    ).toBe(true)
  })

  test('firefox / webkit : fallback backdrop-filter CSS appliqué', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'chromium', 'Test ciblé firefox/webkit')

    await page.goto('/', { waitUntil: 'load' })
    const nav = page.locator('nav[aria-label="Navigation principale"]')
    await expect(nav).toBeVisible()

    const backdrop = await nav.evaluate((el) => {
      const cs = window.getComputedStyle(el)
      const std = cs.backdropFilter
      const webkit = (cs as CSSStyleDeclaration & { webkitBackdropFilter?: string })
        .webkitBackdropFilter
      return std !== '' ? std : (webkit ?? '')
    })
    expect(
      typeof backdrop === 'string' && backdrop.length > 0 && backdrop !== 'none',
      `backdrop-filter attendu sur la nav (valeur: "${backdrop}")`,
    ).toBe(true)
  })
})
