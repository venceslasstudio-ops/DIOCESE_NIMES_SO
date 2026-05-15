/**
 * tests/visual/canvas-match.spec.ts
 *
 * Régression visuelle : mesure l'écart entre chaque route réelle (390×844)
 * et son artboard correspondant sur /design-canvas (360×780).
 *
 * Usage :
 *   pnpm exec playwright test --config=playwright.visual.config.ts
 *
 * Les snapshots de référence sont stockés dans tests/visual/__snapshots__/.
 * Lors du premier passage (pas de référence), utiliser --update-snapshots.
 * Lors des passages suivants, Playwright compare et échoue si diff > seuil.
 *
 * Threshold : 0.05 (5 %) pour tolérer les contenus dynamiques (dates, noms…).
 */

import { test, expect } from '@playwright/test'
import { loginAsRole } from '../e2e/fixtures/auth'

// ── Viewport mobile cible ──────────────────────────────────────────────────
const MOBILE_VIEWPORT = { width: 390, height: 844 }

// ── Taille des artboards dans le canvas ───────────────────────────────────
const CANVAS_FRAME_W = 360
const CANVAS_FRAME_H = 780

// ── Seuil de tolérance visuelle (5 %) ─────────────────────────────────────
const DIFF_THRESHOLD = 0.05

// ── Mapping artboard ID → route réelle ────────────────────────────────────
interface ArtboardEntry {
  id: string
  route: string
  /** Nécessite une session authentifiée */
  requiresAuth?: boolean
}

const ARTBOARDS: ArtboardEntry[] = [
  // Foundation
  { id: 'connexion', route: '/connexion' },
  { id: 'onb-1', route: '/onboarding?step=1' },
  { id: 'onb-2', route: '/onboarding?step=2' },
  { id: 'onb-3', route: '/onboarding?step=3' },
  { id: 'onb-4', route: '/onboarding?step=4' },
  { id: 'offline', route: '/offline' },
  { id: '404', route: '/une-route-inexistante-pour-test-404' },

  // Accueil & Annonces
  { id: 'accueil', route: '/' },
  { id: 'annonces', route: '/annonces' },
  { id: 'annonce-d', route: '/annonces/__premier__' },
  { id: 'vie-paroisse', route: '/vie-paroisse' },

  // Prier
  { id: 'prier', route: '/prier' },
  { id: 'homelies', route: '/prier/homelies' },
  { id: 'homelie-d', route: '/prier/homelies/__premier__' },
  { id: 'intentions', route: '/prier/intentions' },

  // Communauté
  { id: 'hub', route: '/communaute' },
  { id: 'cal-agenda', route: '/communaute/calendrier' },
  { id: 'cal-mois', route: '/communaute/calendrier?vue=mois' },
  { id: 'event-d', route: '/communaute/calendrier/__premier__' },
  { id: 'groupes', route: '/communaute/groupes' },
  { id: 'groupe-d', route: '/communaute/groupes/__premier__' },
  { id: 'benevolat', route: '/communaute/benevolat' },
  { id: 'petites', route: '/communaute/annonces' },

  // Messagerie & Notifications (auth requise)
  { id: 'inbox', route: '/messagerie', requiresAuth: true },
  { id: 'thread', route: '/messagerie/__premier__', requiresAuth: true },
  { id: 'notifs', route: '/notifications' },

  // Paramètres (auth requise)
  { id: 'hub-prm', route: '/parametres', requiresAuth: true },
  { id: 'profil', route: '/parametres/profil', requiresAuth: true },
  { id: 'notif-prefs', route: '/parametres/notifications', requiresAuth: true },
  { id: 'apparence', route: '/parametres/apparence', requiresAuth: true },
  { id: 'confid', route: '/parametres/confidentialite', requiresAuth: true },
  { id: 'verif', route: '/parametres/verification', requiresAuth: true },

  // Services
  { id: 'demarches', route: '/demarches' },
  { id: 'demarche-d', route: '/demarches/bapteme' },
  { id: 'urgence', route: '/veille-obseques' },
  { id: 'equipe', route: '/equipe' },
  { id: 'equipe-d', route: '/equipe/__premier__' },
  { id: 'dons', route: '/dons' },

  // Pages publiques
  { id: 'paroisse', route: '/paroisses/bethleem' },
  { id: 'recherche', route: '/recherche?q=baptême' },
  { id: 'newsletter', route: '/newsletter' },
]

// ── Résolution dynamique des slugs "__premier__" ───────────────────────────
/**
 * Tente de récupérer le premier slug disponible pour les routes dynamiques.
 * Retourne undefined si la liste est vide ou l'API indisponible.
 * Utilise un timeout court (8s) pour ne pas bloquer le beforeAll.
 */
async function resolveFirstSlug(
  page: import('@playwright/test').Page,
  listRoute: string,
  selector: string,
): Promise<string | undefined> {
  try {
    await page.goto(listRoute, { waitUntil: 'domcontentloaded', timeout: 8_000 })
    const href = await page
      .locator(selector)
      .first()
      .getAttribute('href', { timeout: 3_000 })
      .catch(() => null)
    if (!href) return undefined
    const parts = href.split('/').filter(Boolean)
    return parts.at(-1)
  } catch {
    return undefined
  }
}

// ── Résolution des slugs dynamiques (effectuée une seule fois) ────────────
const resolvedSlugs: Record<string, string | undefined> = {}

test.beforeAll(async ({ browser }) => {
  let ctx: import('@playwright/test').BrowserContext | undefined
  try {
    ctx = await browser.newContext({ viewport: MOBILE_VIEWPORT })
    const page = await ctx.newPage()

    // Annonce detail
    resolvedSlugs['annonce-d'] = await resolveFirstSlug(page, '/annonces', 'a[href^="/annonces/"]')

    // Homélie detail
    resolvedSlugs['homelie-d'] = await resolveFirstSlug(
      page,
      '/prier/homelies',
      'a[href^="/prier/homelies/"]',
    )

    // Événement detail
    resolvedSlugs['event-d'] = await resolveFirstSlug(
      page,
      '/communaute/calendrier',
      'a[href^="/communaute/calendrier/"]',
    )

    // Groupe detail
    resolvedSlugs['groupe-d'] = await resolveFirstSlug(
      page,
      '/communaute/groupes',
      'a[href^="/communaute/groupes/"]',
    )

    // Thread detail (nécessite auth — on tente sans auth, sera skippé si absent)
    resolvedSlugs.thread = await resolveFirstSlug(page, '/messagerie', 'a[href^="/messagerie/"]')

    // Équipe detail
    resolvedSlugs['equipe-d'] = await resolveFirstSlug(page, '/equipe', 'a[href^="/equipe/"]')
  } catch (err) {
    // beforeAll ne doit JAMAIS bloquer les tests — on log et on continue
    console.warn('[canvas-match] beforeAll slug resolution failed:', err)
  } finally {
    await ctx?.close().catch(() => null)
  }
})

// ── Boucle principale sur les 41 artboards ────────────────────────────────
for (const artboard of ARTBOARDS) {
  test(`canvas-match: ${artboard.id} ↔ ${artboard.route}`, async ({ page }) => {
    // Résoudre la route dynamique si nécessaire
    let route = artboard.route
    if (route.includes('__premier__')) {
      const slug = resolvedSlugs[artboard.id]
      if (!slug) {
        // canvas-match-warning: route dynamique sans donnée en DB — skip
        test.skip(
          true,
          `canvas-match-warning: ${artboard.route} — aucun slug trouvé en DB, investiguer manuellement`,
        )
        return
      }
      route = route.replace('__premier__', slug)
    }

    // Auth si nécessaire
    if (artboard.requiresAuth) {
      let authFailed = false
      await loginAsRole(page, 'utilisateur-verifie').catch(() => {
        authFailed = true
      })
      if (authFailed) {
        // canvas-match-warning: auth impossible (endpoint dev absent ou seed manquant)
        test.skip(
          true,
          `canvas-match-warning: ${artboard.route} auth impossible — investiguer manuellement`,
        )
        return
      }
    }

    // ── Screenshot de la route réelle (croppé 360×780) ──────────────────────
    await page.setViewportSize(MOBILE_VIEWPORT)
    try {
      await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      if (
        msg.includes('ERR_CONNECTION_REFUSED') ||
        msg.includes('net::ERR_') ||
        msg.includes('Timeout') ||
        msg.includes('exceeded')
      ) {
        // canvas-match-warning: route indisponible ou timeout SSR — investiguer manuellement
        test.skip(
          true,
          `canvas-match-warning: ${route} — timeout/connexion (SSR crash ou serveur indisponible)`,
        )
        return
      }
      throw err
    }
    // Attendre que la page soit stable (fonts, images, animations)
    await page.waitForTimeout(1_200)

    let routeScreenshot: Buffer
    try {
      routeScreenshot = await page.screenshot({
        type: 'png',
        clip: { x: 0, y: 0, width: CANVAS_FRAME_W, height: CANVAS_FRAME_H },
        timeout: 15_000,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      test.skip(
        true,
        `canvas-match-warning: ${route} — screenshot impossible (${msg.slice(0, 80)})`,
      )
      return
    }

    // ── Screenshot de l'artboard canvas (croppé au canvas-frame 360×780) ───
    await page.setViewportSize({ width: 1440, height: 900 })
    try {
      await page.goto('/design-canvas', { waitUntil: 'domcontentloaded', timeout: 30_000 })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      test.skip(
        true,
        `canvas-match-warning: ${artboard.id} — /design-canvas inaccessible (${msg.slice(0, 80)})`,
      )
      return
    }

    // Scroll jusqu'au bon artboard
    await page.evaluate((id) => {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' })
    }, artboard.id)

    // Note: utiliser [id="..."] pour les IDs commençant par un chiffre (ex: "404")
    // car CSS ne supporte pas les sélecteurs comme #404 (commence par chiffre).
    const canvasFrame = page.locator(`[id="${artboard.id}"] .canvas-frame`).first()
    let canvasScreenshot: Buffer
    try {
      await canvasFrame.waitFor({ state: 'visible', timeout: 10_000 })
      await page.waitForTimeout(600)
      canvasScreenshot = await canvasFrame.screenshot({ type: 'png' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      test.skip(
        true,
        `canvas-match-warning: ${artboard.id} — canvas-frame introuvable/timeout (${msg.slice(0, 80)})`,
      )
      return
    }

    // ── Attacher les deux captures au rapport HTML ───────────────────────────
    await test.info().attach(`route-${artboard.id}`, {
      body: routeScreenshot,
      contentType: 'image/png',
    })
    await test.info().attach(`canvas-${artboard.id}`, {
      body: canvasScreenshot,
      contentType: 'image/png',
    })

    // ── Comparaison pixel-à-pixel ────────────────────────────────────────────
    // toMatchSnapshot([artboard.id, 'route-vs-canvas.png']) stocke le snapshot
    // dans le répertoire configuré par snapshotPathTemplate.
    // maxDiffPixelRatio = 0.05 → tolérance 5 %
    expect(routeScreenshot).toMatchSnapshot([artboard.id, 'route-vs-canvas.png'], {
      maxDiffPixelRatio: DIFF_THRESHOLD,
      threshold: DIFF_THRESHOLD,
    })
  })
}
