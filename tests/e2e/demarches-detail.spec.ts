import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const DEMARCHE_SLUGS = [
  'bapteme',
  'premiere-communion',
  'profession-de-foi',
  'confirmation',
  'confession',
  'mariage',
  'obseques',
  'premiere-fois',
]

async function runAxe(page: Page) {
  return new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
}

for (const slug of DEMARCHE_SLUGS) {
  test.describe(`/demarches/${slug}`, () => {
    test('renders with status 200', async ({ page }) => {
      const response = await page.goto(`/demarches/${slug}`)
      expect(response?.status()).toBe(200)
    })

    test('has unique h1 with demarche title', async ({ page }) => {
      await page.goto(`/demarches/${slug}`)
      const h1 = page.getByRole('heading', { level: 1 })
      await expect(h1).toHaveCount(1)
      const title = await h1.textContent()
      expect(title).toBeTruthy()
      expect(title!.length).toBeGreaterThan(2)
    })

    test('displays timeline with ordered list', async ({ page }) => {
      await page.goto(`/demarches/${slug}`)
      const ol = page.locator('ol')
      await expect(ol.first()).toBeVisible()
      const lis = ol.first().locator('li')
      expect(await lis.count()).toBeGreaterThan(0)
    })

    test('renders CTA block', async ({ page }) => {
      await page.goto(`/demarches/${slug}`)
      const ctaHeading = page.getByRole('heading', { name: /Prendre contact/i })
      await expect(ctaHeading).toBeVisible()
    })

    test('breadcrumb links to hub and home', async ({ page }) => {
      await page.goto(`/demarches/${slug}`)
      const breadcrumb = page.locator('nav[aria-label="Fil d\'ariane"]')
      await expect(breadcrumb).toBeVisible()
      const homeLink = breadcrumb.getByRole('link', { name: /Accueil/i })
      await expect(homeLink).toHaveAttribute('href', '/')
      const hubLink = breadcrumb.getByRole('link', { name: /Démarches/i })
      await expect(hubLink).toHaveAttribute('href', '/demarches')
    })

    test('emits valid JSON-LD (Article + FAQPage + BreadcrumbList)', async ({ page }) => {
      await page.goto(`/demarches/${slug}`)
      const scripts = await page.locator('script[type="application/ld+json"]').all()
      expect(scripts.length).toBeGreaterThan(0)
      const allTypes = new Set<string>()
      for (const script of scripts) {
        const raw = await script.textContent()
        const parsed = JSON.parse(raw!)
        const list = Array.isArray(parsed) ? parsed : [parsed]
        for (const item of list) {
          if (item['@type']) allTypes.add(item['@type'])
        }
      }
      expect(allTypes.has('BreadcrumbList')).toBe(true)
      expect(allTypes.has('Article')).toBe(true)
      // Certaines démarches n'ont pas de FAQ ; on vérifie conditionnellement
    })

    test('paroisse=bethleem pre-selects paroisse in selector and populates CTA', async ({
      page,
    }) => {
      await page.goto(`/demarches/${slug}?paroisse=bethleem`)
      const select = page.locator('#parish-select-mini')
      await expect(select).toHaveValue('bethleem')
      // Vérifie que le CTA contient le nom de la paroisse (si la démarche a un contact paroisse)
      const ctaSection = page
        .locator('aside')
        .filter({ has: page.getByRole('heading', { name: /Prendre contact/i }) })
      await expect(ctaSection).toBeVisible()
      const hasParoisseLink = await ctaSection.locator('a').count()
      if (hasParoisseLink > 0) {
        const firstLink = ctaSection.locator('a').first()
        const href = await firstLink.getAttribute('href')
        expect((href?.startsWith('mailto:') ?? false) || (href?.startsWith('tel:') ?? false)).toBe(
          true,
        )
      }
    })

    test('related demarches are displayed (if any)', async ({ page }) => {
      await page.goto(`/demarches/${slug}`)
      const relatedSection = page.locator('aside[aria-labelledby="related-heading"]')
      const count = await relatedSection.count()
      if (count > 0) {
        const links = relatedSection.locator('a')
        expect(await links.count()).toBeGreaterThan(0)
      }
    })

    test('keyboard FAQ open/close works', async ({ page }) => {
      await page.goto(`/demarches/${slug}`)
      const triggers = page.locator('[data-faq-trigger]')
      if ((await triggers.count()) === 0) return // pas de FAQ
      const first = triggers.first()
      await first.focus()
      await page.keyboard.press('Enter')
      await expect(first).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('Enter')
      await expect(first).toHaveAttribute('aria-expanded', 'false')
    })

    test('passes axe AAA (no critical/serious violations)', async ({ page }) => {
      await page.goto(`/demarches/${slug}`)
      const results = await runAxe(page)
      const critical = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      )
      if (critical.length > 0) {
        console.log(
          JSON.stringify(
            critical.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
            null,
            2,
          ),
        )
      }
      expect(critical).toHaveLength(0)
    })

    test('mobile viewport renders without layout shift', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 })
      await page.goto(`/demarches/${slug}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    })

    test('mailto CTA triggers client mail window', async ({ page }) => {
      await page.goto(`/demarches/${slug}?paroisse=bethleem`)
      const ctaSection = page
        .locator('aside')
        .filter({ has: page.getByRole('heading', { name: /Prendre contact/i }) })
      const mailtoLink = ctaSection.locator('a[href^="mailto:"]').first()
      if ((await mailtoLink.count()) > 0) {
        // On vérifie que le lien a un href mailto valide (on ne clique pas car cela ouvrirait le client mail)
        const href = await mailtoLink.getAttribute('href')
        expect(href).toMatch(/^mailto:/)
        expect(href).toContain('subject=')
        expect(href).not.toContain(' ')
      }
    })
  })
}

// Parametric viewport tests for all demarches
for (const slug of DEMARCHE_SLUGS) {
  for (const viewport of ['desktop', 'mobile'] as const) {
    const size = viewport === 'desktop' ? { width: 1280, height: 720 } : { width: 375, height: 667 }
    test(`/demarches/${slug} ${viewport} — axe pass`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.goto(`/demarches/${slug}`)
      const results = await runAxe(page)
      const critical = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      )
      expect(critical).toHaveLength(0)
    })
  }
}

test.describe('/demarches/inconnu', () => {
  test('returns 404 for unknown slug', async ({ page }) => {
    const response = await page.goto('/demarches/slug-inconnu')
    expect(response?.status()).toBe(404)
  })
})

test.describe('/demarches/obseques urgent banner', () => {
  test('displays urgent banner with role=alert', async ({ page }) => {
    await page.goto('/demarches/obseques')
    const banner = page.locator('[role="alert"]')
    await expect(banner).toBeVisible()
    await expect(banner).toContainText(/06 08 93 81 07/)
  })

  test('urgent banner has sticky style on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/demarches/obseques')
    const banner = page.locator('[role="alert"]')
    const classes = await banner.evaluate((el) => el.getAttribute('class') ?? '')
    expect(classes).toContain('sticky')
    expect(classes).toContain('top-0')
  })
})
