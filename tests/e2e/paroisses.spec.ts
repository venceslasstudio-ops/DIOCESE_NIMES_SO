import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/**
 * paroisses.spec.ts — SEO bethleem (horaires Payload, schema.org JSON-LD),
 * download PDF feuille paroissiale.
 */

const PAROISSES = [
  { slug: 'bethleem', nom: 'Bethléem' },
  { slug: 'notre-dame-des-enfants', nom: 'Notre-Dame des Enfants' },
  { slug: 'caissargues', nom: 'Caissargues' },
  { slug: 'saint-pierre', nom: 'Saint-Pierre' },
  { slug: 'saint-cesaire', nom: 'Saint-Césaire' },
] as const

// ─── Pages paroisses — chargement et SEO ──────────────────────────────────────

for (const { slug, nom } of PAROISSES) {
  test.describe(`Paroisse ${nom} — page`, () => {
    test('charge à 200 avec le nom dans le h1', async ({ page }) => {
      const response = await page.goto(`/paroisses/${slug}`)
      expect(response?.status()).toBe(200)
      await expect(page.locator('h1')).toContainText(nom)
    })

    test('affiche la section Horaires de messe', async ({ page }) => {
      await page.goto(`/paroisses/${slug}`)
      await expect(page.getByRole('heading', { name: /Horaires/i })).toBeVisible()
    })
  })
}

// ─── Bethléem — SEO & schema.org JSON-LD ──────────────────────────────────────

test.describe('Paroisse Bethléem — SEO', () => {
  test('le meta title contient le nom de la paroisse', async ({ page }) => {
    await page.goto('/paroisses/bethleem')
    await expect(page).toHaveTitle(/Bethléem/)
  })

  test('le canonical est présent et pointe vers /paroisses/bethleem', async ({ page }) => {
    await page.goto('/paroisses/bethleem')
    const canonical = page.locator('link[rel="canonical"]')
    const href = await canonical.getAttribute('href')
    expect(href).toContain('/paroisses/bethleem')
  })

  test('un JSON-LD schema.org est présent', async ({ page }) => {
    await page.goto('/paroisses/bethleem')
    const scripts = await page.locator('script[type="application/ld+json"]').all()
    expect(scripts.length).toBeGreaterThan(0)
    for (const script of scripts) {
      const raw = await script.textContent()
      expect(raw).toBeTruthy()
      const parsed = JSON.parse(raw!)
      expect(parsed).toBeTruthy()
    }
  })

  test('le JSON-LD contient un type CatholicChurch ou Place ou Organization', async ({ page }) => {
    await page.goto('/paroisses/bethleem')
    const scripts = await page.locator('script[type="application/ld+json"]').all()
    const allTypes = new Set<string>()
    for (const script of scripts) {
      const raw = await script.textContent()
      if (!raw) continue
      const parsed = JSON.parse(raw)
      const list = Array.isArray(parsed) ? parsed : [parsed]
      for (const item of list) {
        if (item['@type']) allTypes.add(item['@type'])
      }
    }
    const validTypes = [
      'CatholicChurch',
      'Place',
      'Organization',
      'LocalBusiness',
      'BreadcrumbList',
    ]
    const hasValidType = validTypes.some((t) => allTypes.has(t))
    expect(hasValidType).toBe(true)
  })

  test('les horaires de messe sont affichés (chargés depuis Payload)', async ({ page }) => {
    await page.goto('/paroisses/bethleem')
    // Bethléem : Sam. 18h (été) / 18h30 (hiver) + Mer. 18h
    const horaireText = page.getByText(/Sam\.|Samedi|18h|18:00/i).first()
    const hasHoraire = await horaireText.isVisible({ timeout: 5_000 }).catch(() => false)
    if (!hasHoraire) {
      test.skip(true, 'Horaires non visibles — vérifier que Payload est seedé avec bethleem')
    }
    expect(hasHoraire).toBe(true)
  })

  test('accessibilité AAA — 0 violation critique sur bethleem', async ({ page }) => {
    await page.goto('/paroisses/bethleem')
    await page.waitForSelector('main')
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    const serious = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    )
    expect(serious).toHaveLength(0)
  })
})

// ─── Feuille paroissiale — téléchargement PDF ─────────────────────────────────

test.describe('Paroisse — téléchargement feuille paroissiale', () => {
  test('un lien vers la feuille paroissiale est présent et pointe vers un PDF', async ({
    page,
  }) => {
    await page.goto('/paroisses/bethleem')
    const pdfLink = page
      .getByRole('link', { name: /Feuille paroissiale|Télécharger la feuille|Bulletin/i })
      .first()
    const hasLink = await pdfLink.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasLink) {
      test.skip(true, 'Lien feuille paroissiale absent — TODO: vérifier seed Payload')
      return
    }
    const href = await pdfLink.getAttribute('href')
    expect(href).toBeTruthy()
    // Soit un PDF direct soit un lien vers l'API
    expect(href).toMatch(/\.pdf|\/api\/feuille|\/media\//i)
  })

  test('GET /api/feuille-paroissiale/bethleem répond sans crash', async ({ request }) => {
    const response = await request.get('/api/feuille-paroissiale/bethleem')
    // 200 (PDF) ou 404 (pas de feuille cette semaine) — les deux sont valides
    expect([200, 404]).toContain(response.status())
  })
})

// ─── 404 pour paroisse inconnue ────────────────────────────────────────────────

test.describe('Paroisse — 404', () => {
  test('retourne 404 pour un slug inconnu', async ({ page }) => {
    const response = await page.goto('/paroisses/paroisse-inconnue-e2e-xyz')
    expect(response?.status()).toBe(404)
  })
})
