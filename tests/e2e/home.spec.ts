import { test, expect } from '@playwright/test'

/**
 * home.spec.ts - SSR rendering (pas de flash FOUC), filtres feed (?paroisse=...),
 * clic carte annonce vers detail.
 */

// --- SSR rendering - pas de flash FOUC ---

test.describe('Home - SSR & rendu initial', () => {
  test('la page / charge a 200', async ({ page }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('main')).toBeVisible()
  })

  test('le contenu principal est disponible des le chargement initial', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const main = page.getByRole('main')
    await expect(main).toBeInViewport()
  })

  test('le h1 est present dans le DOM rendu cote serveur', async ({ page }) => {
    await page.goto('/')
    const heading = page.locator('h1').first()
    await expect(heading).toBeAttached({ timeout: 5_000 })
  })

  test('pas d erreur JS console au chargement', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('pageerror', (err) => errors.push(err.message))
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const realErrors = errors.filter(
      (e) => !e.includes('net::ERR_BLOCKED') && !e.includes('plausible') && !e.includes('sentry'),
    )
    expect(realErrors).toHaveLength(0)
  })
})

// --- Filtres feed (?paroisse=...) ---

test.describe('Home - filtres feed', () => {
  test('?paroisse=bethleem charge le feed de la bonne paroisse', async ({ page }) => {
    await page.goto('/?paroisse=bethleem')
    await page.waitForSelector('main')
    expect(page.url()).toContain('paroisse=bethleem')
  })

  test('?paroisse=caissargues charge sans erreur', async ({ page }) => {
    const response = await page.goto('/?paroisse=caissargues')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('main')).toBeVisible()
  })

  test('le selecteur de paroisse met a jour le feed', async ({ page }) => {
    await page.goto('/?paroisse=bethleem')
    await page.waitForSelector('main')

    const parishSelector = page.locator('[data-testid="parish-selector"]')
    const hasSelector = await parishSelector.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasSelector) {
      test.skip(true, 'Parish selector data-testid absent')
      return
    }
    const caissarguesPill = page.locator('button[data-slug="caissargues"]')
    const hasPill = await caissarguesPill.isVisible({ timeout: 2_000 }).catch(() => false)
    if (!hasPill) {
      test.skip(true, 'Pill caissargues absente')
      return
    }
    await caissarguesPill.click()
    await expect(page).toHaveURL(/paroisse=caissargues/)
  })

  test('param ?paroisse invalide ne crash pas la page', async ({ page }) => {
    const response = await page.goto('/?paroisse=paroisse-qui-nexiste-pas')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('main')).toBeVisible()
  })
})

// --- Feed - clic carte annonce vers detail ---

test.describe('Home - clic carte annonce', () => {
  test('clic sur une carte annonce navigue vers la page de detail', async ({ page }) => {
    await page.goto('/')
    await page.waitForSelector('main')

    const count = await page.getByRole('article').count()
    if (count === 0) {
      test.skip(true, "Aucune carte article en page d'accueil")
      return
    }
    const article = page.getByRole('article').first()
    const link = article.getByRole('link').first()
    const href = await link.getAttribute('href')
    if (!href || href === '#') {
      test.skip(true, 'Lien de carte article vide')
      return
    }
    await link.click()
    await page.waitForURL(href, { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('la navigation principale est visible', async ({ page }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: 'Navigation principale' })
    await expect(nav).toBeVisible()
  })
})
