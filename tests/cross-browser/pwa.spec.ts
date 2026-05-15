/**
 * tests/cross-browser/pwa.spec.ts
 *
 * Checks PWA essentiels (chromium uniquement) :
 *   - manifest.json valide (name, short_name, icons 192+512 png + maskable, theme_color, display)
 *   - service worker (sw.js) servi en 200
 *   - apple-touch-icon 180 disponible
 *   - mode offline : la navigation tombe sur la page hors connexion une fois
 *     le service worker actif. Skip propre si SW non enregistré dans le contexte.
 *
 * Usage : pnpm test:cross-browser -- tests/cross-browser/pwa.spec.ts
 */
import { expect, test } from '@playwright/test'

interface ManifestIcon {
  src: string
  sizes?: string
  type?: string
  purpose?: string
}

interface PwaManifest {
  name?: unknown
  short_name?: unknown
  description?: unknown
  start_url?: unknown
  display?: unknown
  theme_color?: unknown
  background_color?: unknown
  icons?: ManifestIcon[]
}

// ── Tous les tests PWA tournent sur chromium uniquement ────────────────────
test.beforeEach(({ browserName }) => {
  test.skip(browserName !== 'chromium', 'Checks PWA limités à chromium')
})

test.describe('PWA — manifest.json', () => {
  test('200 + champs requis (name, short_name, theme_color, display)', async ({ request }) => {
    const res = await request.get('/manifest.json')
    expect(res.status()).toBe(200)

    const manifest = (await res.json()) as PwaManifest
    expect(typeof manifest.name).toBe('string')
    expect((manifest.name as string).length).toBeGreaterThan(0)
    expect(typeof manifest.short_name).toBe('string')
    expect((manifest.short_name as string).length).toBeGreaterThan(0)
    expect(typeof manifest.theme_color).toBe('string')
    expect(typeof manifest.display).toBe('string')
    expect(['standalone', 'fullscreen', 'minimal-ui', 'browser']).toContain(
      manifest.display as string,
    )
  })

  test('icons incluent 192 + 512 PNG + maskable', async ({ request }) => {
    const res = await request.get('/manifest.json')
    const manifest = (await res.json()) as PwaManifest
    const icons = Array.isArray(manifest.icons) ? manifest.icons : []
    expect(icons.length).toBeGreaterThan(0)

    const has192Png = icons.some((i) => i.sizes === '192x192' && i.type === 'image/png')
    const has512Png = icons.some((i) => i.sizes === '512x512' && i.type === 'image/png')
    const hasMaskable = icons.some(
      (i) =>
        typeof i.purpose === 'string' &&
        i.purpose.split(/\s+/).includes('maskable') &&
        (i.sizes === '192x192' || i.sizes === '512x512'),
    )

    expect(has192Png, 'icon 192x192 PNG manquante').toBe(true)
    expect(has512Png, 'icon 512x512 PNG manquante').toBe(true)
    expect(hasMaskable, 'icon maskable 192 ou 512 manquante').toBe(true)
  })
})

test.describe('PWA — service worker', () => {
  test('GET /sw.js → 200', async ({ request }) => {
    const res = await request.get('/sw.js')
    expect(res.status()).toBe(200)
    const ct = res.headers()['content-type'] ?? ''
    expect(ct).toMatch(/javascript|application\/javascript/i)
  })
})

test.describe('PWA — apple-touch-icon', () => {
  test('apple-icon-180.png disponible (200)', async ({ request }) => {
    // Le repo expose /icons/apple-icon-180.png (pwa-asset-generator).
    const res = await request.get('/icons/apple-icon-180.png')
    expect(res.status()).toBe(200)
    const ct = res.headers()['content-type'] ?? ''
    expect(ct).toMatch(/image\/png/i)
  })
})

test.describe('PWA — mode offline', () => {
  test('reload offline → page hors ligne ou page mise en cache', async ({ page, context }) => {
    // Charger la page une première fois pour permettre l'enregistrement du SW.
    await page.goto('/', { waitUntil: 'load' })

    // Attendre l'activation du SW (max 10 s). Skip si l'enregistrement n'a pas
    // eu lieu (dev sans HTTPS, désactivé en local, etc.).
    const swReady = await page
      .evaluate(async () => {
        if (!('serviceWorker' in navigator)) return false
        try {
          const reg = await navigator.serviceWorker.getRegistration()
          if (!reg) return false
          if (reg.active) return true
          await new Promise<void>((resolve) => {
            const target = reg.installing ?? reg.waiting
            if (!target) {
              resolve()
              return
            }
            target.addEventListener('statechange', () => {
              if (target.state === 'activated') resolve()
            })
          })
          return Boolean((await navigator.serviceWorker.getRegistration())?.active)
        } catch {
          return false
        }
      })
      .catch(() => false)

    if (!swReady) {
      test.skip(true, 'Service worker non enregistré/activé dans ce contexte — skip offline test')
    }

    await context.setOffline(true)
    try {
      await page.reload({ waitUntil: 'load' })
    } catch {
      // Certains navigateurs throw sur reload offline si rien n'est cache —
      // on retombera sur l'assertion textuelle ci-dessous.
    }

    const body = await page.locator('body').innerText()
    expect(
      /hors[- ]?ligne|hors connexion|offline/i.test(body),
      `La page offline doit s'afficher (body: "${body.slice(0, 200)}")`,
    ).toBe(true)

    await context.setOffline(false)
  })
})
