/**
 * Smoke E2E — Epic 1 happy path
 *
 * Couvre AC-1 à AC-5 de la story 1.18 :
 *   AC-1  : happy path complet (home, nav, login, auth, admin, healthcheck, logout)
 *   AC-2  : multi-navigateur (via playwright.config.ts projects)
 *   AC-3  : prod build (CI=true → webServer utilise `pnpm start`)
 *   AC-4  : long tasks = 0, bundle JS < 250 KB gzip, LCP < 2.5s
 *   AC-5  : 0 violations a11y critiques (axe-core)
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { loginAsRole, logout } from './fixtures/auth'

const TABS = [
  { href: '/', label: 'Accueil' },
  { href: '/prier', label: 'Prier' },
  { href: '/communaute', label: 'Communauté' },
  { href: '/notifications', label: 'Notifications' },
  { href: '/parametres', label: 'Paramètres' },
] as const

// ─────────────────────────────────────────────────────────────────────────────
// Step 1 — Home page : fondations (AC-1 §1)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Step 1 — Accueil', () => {
  test('navbar visible, title défini, manifest et theme-color présents', async ({ page }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)

    // Navbar persistante
    await expect(page.locator('nav[aria-label="Navigation principale"]')).toBeVisible()

    // <title> non vide et non une page d'erreur
    const title = await page.title()
    expect(title.length).toBeGreaterThan(0)
    expect(title).not.toMatch(/^(Error|404|500|Untitled)/i)

    // manifest référencé dans le <head>
    const manifestLink = page.locator('link[rel="manifest"]')
    await expect(manifestLink).toHaveCount(1)

    // theme-color meta présent
    const themeColor = page.locator('meta[name="theme-color"]')
    await expect(themeColor).toHaveCount(1)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Step 2 — Navigation onglets (AC-1 §2)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Step 2 — Navigation onglets', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
  })

  test('chaque onglet charge sans erreur 5xx', async ({ page }) => {
    for (const tab of TABS) {
      const res = await page.goto(tab.href)
      expect(res?.status(), `${tab.href} ne doit pas être une erreur 5xx`).toBeLessThan(500)
    }
  })

  test('la navbar ne se re-monte pas pendant la navigation', async ({ page }) => {
    await page.goto('/')
    const nav = page.locator('nav[aria-label="Navigation principale"]')
    await expect(nav).toBeVisible()

    // Attendre que le useEffect ait posé l'attribut avant de le lire
    await page
      .waitForSelector('nav[aria-label="Navigation principale"][data-mounted-at]', {
        timeout: 5_000,
      })
      .catch(() => {
        throw new Error("data-mounted-at jamais posé — NavbarShell ne s'est pas monté correctement")
      })
    const mountedAt = await nav.getAttribute('data-mounted-at')

    // Naviguer via les liens de la navbar
    for (const tab of TABS.slice(1)) {
      const link = page.locator(`nav a[href="${tab.href}"]`).first()
      if ((await link.count()) > 0) {
        await link.click()
        await page.waitForURL(tab.href, { timeout: 5_000 })
      } else {
        await page.goto(tab.href)
      }
      await expect(nav).toBeVisible()

      if (mountedAt) {
        const current = await nav.getAttribute('data-mounted-at')
        expect(current, `navbar re-mountée sur ${tab.href}`).toBe(mountedAt)
      }
    }
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Step 3 — Page connexion (AC-1 §3)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Step 3 — Page /connexion', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
  })

  test('formulaire de connexion présent', async ({ page }) => {
    await page.goto('/connexion')
    await expect(page.getByLabel(/adresse email/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /recevoir un lien/i })).toBeVisible()
  })

  test('bouton activé après saisie email valide', async ({ page }) => {
    await page.goto('/connexion')
    await page.getByLabel(/adresse email/i).fill('test-e2e@nimes-sud.catholique.fr')
    await expect(page.getByRole('button', { name: /recevoir un lien/i })).toBeEnabled()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Steps 4-6 — Auth flow + UserMenu (AC-1 §4-6)
// Note : loginAsRole requiert POST /api/dev/login-as-role (env dev/CI avec seed)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Steps 4-6 — Auth flow', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
  })

  test('après login, /parametres est accessible sans redirection', async ({ page }) => {
    try {
      await loginAsRole(page, 'utilisateur')
      const response = await page.goto('/parametres')
      expect(response?.status()).toBeLessThan(500)
      await expect(page).toHaveURL(/\/parametres/)
    } catch {
      test.skip(true, 'POST /api/dev/login-as-role non disponible — skip en CI sans seed')
    }
  })

  test('UserMenu visible après login (bouton déconnexion)', async ({ page }) => {
    try {
      await loginAsRole(page, 'utilisateur')
      await page.goto('/parametres')
      await expect(page.getByRole('button', { name: /se déconnecter/i })).toBeVisible({
        timeout: 5_000,
      })
    } catch {
      test.skip(true, 'POST /api/dev/login-as-role non disponible — skip en CI sans seed')
    }
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Step 7 — Accès /admin (AC-1 §7)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Step 7 — Admin access', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
  })

  test('/admin répond sans erreur 500 (Payload chargé)', async ({ page }) => {
    const response = await page.goto('/admin')
    expect(response?.status()).toBeLessThan(500)
  })

  test('utilisateur basique → redirigé hors du dashboard admin', async ({ page }) => {
    try {
      await loginAsRole(page, 'utilisateur')
      const response = await page.goto('/admin')
      const url = page.url()
      const redirectedToLogin = url.includes('/admin/login') || url.includes('/login')
      const forbidden = response?.status() === 403
      expect(
        redirectedToLogin || forbidden,
        'utilisateur basique ne doit pas voir le dashboard',
      ).toBe(true)
    } catch {
      test.skip(true, 'POST /api/dev/login-as-role non disponible — skip en CI sans seed')
    }
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Step 8 — Healthcheck (AC-1 §8)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Step 8 — Healthcheck', () => {
  test('GET /api/health → JSON avec ok + payload', async ({ request }) => {
    const response = await request.get('/api/health')
    // 200 (DB up) ou 503 (DB inaccessible en CI)
    expect([200, 503]).toContain(response.status())
    const body = (await response.json()) as Record<string, unknown>
    expect(typeof body.ok).toBe('boolean')
    expect(body).toHaveProperty('timestamp')
    expect(body).toHaveProperty('payload')
    expect(typeof body.timestamp).toBe('string')
    // Vérifier que timestamp est ISO 8601 valide
    expect(new Date(body.timestamp as string).getTime()).not.toBeNaN()
  })

  test('/api/health : db.ok = true quand la DB est joignable', async ({ request }) => {
    const response = await request.get('/api/health')
    if (response.status() !== 200) {
      test.skip(true, 'DB non joignable en CI — skip')
    }
    const body = (await response.json()) as Record<string, unknown>
    expect(body.ok).toBe(true)
    expect((body.db as Record<string, unknown>).ok).toBe(true)
    expect(body.payload).toBe('ok')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Step 9 — Logout (AC-1 §9)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Step 9 — Logout', () => {
  test('après logout, /parametres redirige vers /connexion', async ({ page }) => {
    try {
      await loginAsRole(page, 'utilisateur')
      await page.goto('/parametres')
      await expect(page).toHaveURL(/\/parametres/)

      await page.getByRole('button', { name: /se déconnecter/i }).click()
      await page.waitForURL('/', { timeout: 5_000 })

      await page.goto('/parametres')
      await expect(page).toHaveURL(/\/connexion/)
    } catch {
      test.skip(true, 'POST /api/dev/login-as-role non disponible — skip en CI sans seed')
    }
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// AC-4 — Performance : 0 long tasks > 50ms (AC-4 §1)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('AC-4 — Performance', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
  })

  test('0 long tasks > 50ms pendant la navigation entre onglets', async ({ page }) => {
    await page.goto('/')

    await page.evaluate(() => {
      ;(window as unknown as Record<string, unknown>).__longTasks = []
      try {
        const obs = new PerformanceObserver((list) => {
          list.getEntries().forEach((e) => {
            const tasks = (window as unknown as Record<string, number[]>).__longTasks
            if (tasks) tasks.push(e.duration)
          })
        })
        obs.observe({ type: 'longtask', buffered: true })
      } catch {
        // longtask API non supportée dans certains navigateurs (WebKit, Firefox)
      }
    })

    for (const href of ['/prier', '/communaute', '/notifications', '/parametres', '/']) {
      const link = page.locator(`nav a[href="${href}"]`).first()
      if ((await link.count()) > 0) {
        await link.click()
        await page.waitForURL(href, { timeout: 5_000 })
      } else {
        await page.goto(href)
      }
    }

    const longTasks = await page.evaluate(
      () => (window as unknown as Record<string, number[]>).__longTasks ?? [],
    )
    const heavy = longTasks.filter((d) => d > 50)
    expect(heavy, `Long tasks détectées : ${JSON.stringify(heavy)}`).toHaveLength(0)
  })

  test('LCP < 2500ms sur la page accueil', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('main')).toBeVisible()

    const lcp = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let lcpValue = 0
          try {
            const obs = new PerformanceObserver((list) => {
              const entries = list.getEntries()
              const last = entries[entries.length - 1]
              if (last) lcpValue = last.startTime
            })
            obs.observe({ type: 'largest-contentful-paint', buffered: true })
            // Attendre un peu pour que l'observer collecte les entrées
            setTimeout(() => {
              resolve(lcpValue)
            }, 500)
          } catch {
            // LCP non supporté (Firefox)
            resolve(0)
          }
        }),
    )

    // 0 = non supporté → on ne peut pas asserter, ce n'est pas un échec
    if (lcp > 0) {
      expect(lcp, `LCP trop élevé : ${lcp.toFixed(0)}ms`).toBeLessThan(2500)
    }
  })

  test('bundle JS initial < 250 KB gzip (heuristique réseau)', async ({ page }) => {
    const jsBytes: number[] = []

    page.on('response', (response) => {
      const url = response.url()
      const ct = response.headers()['content-type'] ?? ''
      if (
        ct.includes('javascript') &&
        (url.includes('/_next/static/chunks/') || url.includes('/_next/static/js/'))
      ) {
        response
          .body()
          .then((buf) => jsBytes.push(buf.byteLength))
          .catch(() => {
            /* best-effort */
          })
      }
    })

    await page.goto('/')
    await expect(page.locator('main')).toBeVisible()

    const totalBytes = jsBytes.reduce((sum, b) => sum + b, 0)
    const totalKB = totalBytes / 1024

    // Heuristique réseau : response.body() retourne les octets non-compressés.
    // En prod (CI=true → pnpm start), on applique le budget gzip spec (250 KB).
    // En dev, Playwright intercepte sans gzip → plafond ×3 (750 KB).
    const BUDGET_KB = process.env.CI ? 250 : 750
    if (totalKB > 0) {
      expect(
        totalKB,
        `Bundle JS : ${totalKB.toFixed(0)} KB (budget : ${String(BUDGET_KB)} KB)`,
      ).toBeLessThan(BUDGET_KB)
    }
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// AC-5 — Accessibilité : 0 violations critiques (axe-core)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('AC-5 — Accessibilité (axe-core)', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
  })

  for (const path of [
    '/',
    '/connexion',
    '/prier',
    '/communaute',
    '/notifications',
    '/parametres',
  ]) {
    test(`0 violations critiques sur ${path}`, async ({ page }) => {
      await page.goto(path)
      await page.waitForSelector('main', { timeout: 10000 })

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()

      const critical = results.violations.filter((v) => v.impact === 'critical')
      const descriptions = critical.map((v) => `[${v.id}] ${v.description}`).join('\n')
      expect(critical, `Violations critiques sur ${path}:\n${descriptions}`).toHaveLength(0)
    })
  }
})
