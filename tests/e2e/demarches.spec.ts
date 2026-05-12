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
  return new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag2aaa', 'wcag21aaa'])
    .analyze()
}

test.describe('/demarches hub', () => {
  test('renders 8 démarche cards with proper headings', async ({ page }) => {
    const response = await page.goto('/demarches')
    expect(response?.status()).toBe(200)

    await expect(
      page.getByRole('heading', { level: 1, name: /Les démarches catholiques/i }),
    ).toBeVisible()

    // 8 cards (rendered via [data-demarche-card])
    const cards = page.locator('[data-demarche-card]')
    await expect(cards).toHaveCount(8)
  })

  test('each card link points to /demarches/<slug>', async ({ page }) => {
    await page.goto('/demarches')
    for (const slug of DEMARCHE_SLUGS) {
      const card = page.locator(`article[data-slug="${slug}"]`)
      await expect(card).toBeVisible()
      const link = card.getByRole('link').first()
      const href = await link.getAttribute('href')
      expect(href).toBe(`/demarches/${slug}`)
    }
  })

  test('obsèques card displays urgent badge with phone', async ({ page }) => {
    await page.goto('/demarches')
    const obseques = page.locator('article[data-slug="obseques"]')
    await expect(obseques).toBeVisible()
    await expect(obseques).toHaveAttribute('data-urgent', 'true')
    await expect(obseques.getByText(/Urgence — 06\s?08\s?93\s?81\s?07/)).toBeVisible()
  })

  test('paroisse=bethleem propagates the query into each card link + shows banner', async ({
    page,
  }) => {
    await page.goto('/demarches?paroisse=bethleem')
    await expect(page.getByText(/Démarches pour la paroisse/i)).toBeVisible()
    for (const slug of DEMARCHE_SLUGS) {
      const card = page.locator(`article[data-slug="${slug}"]`)
      const link = card.getByRole('link').first()
      const href = await link.getAttribute('href')
      expect(href).toBe(`/demarches/${slug}?paroisse=bethleem`)
    }
  })

  test('invalid paroisse param is ignored (no banner)', async ({ page }) => {
    await page.goto('/demarches?paroisse=fake-paroisse')
    await expect(page.getByText(/Démarches pour la paroisse/i)).toHaveCount(0)
  })

  test('FAQ accordion opens and closes via click and keyboard', async ({ page }) => {
    await page.goto('/demarches')
    const triggers = page.locator('[data-faq-trigger]')
    await expect(triggers.first()).toBeVisible()
    const firstTrigger = triggers.first()
    await firstTrigger.click()
    await expect(firstTrigger).toHaveAttribute('aria-expanded', 'true')

    // Re-click closes
    await firstTrigger.click()
    await expect(firstTrigger).toHaveAttribute('aria-expanded', 'false')

    // Keyboard: focus first, arrow down moves focus to second
    await firstTrigger.focus()
    await page.keyboard.press('ArrowDown')
    const focusedId = await page.evaluate(() => document.activeElement?.id ?? '')
    const secondId = await triggers.nth(1).getAttribute('id')
    expect(focusedId).toBe(secondId)
  })

  test('orientation quick picker scrolls to the right section', async ({ page }) => {
    await page.goto('/demarches')
    // Click "Pour un proche décédé" → focus moves into group-deuil (obsèques)
    const deuilRadio = page.getByRole('radio', { name: /Pour un proche décédé/i })
    await deuilRadio.check()
    const obsequesLink = page.locator('article[data-slug="obseques"] a').first()
    await expect(obsequesLink).toBeFocused()
  })

  test('emits valid JSON-LD (Breadcrumb + ItemList + FAQPage)', async ({ page }) => {
    await page.goto('/demarches')
    const scripts = await page.locator('script[type="application/ld+json"]').all()
    expect(scripts.length).toBeGreaterThan(0)
    for (const script of scripts) {
      const raw = await script.textContent()
      expect(raw).toBeTruthy()
      const parsed = JSON.parse(raw!)
      expect(Array.isArray(parsed) ? parsed : [parsed]).toBeTruthy()
    }
    // Verify at least one entry is FAQPage and one BreadcrumbList
    const allTypes = new Set<string>()
    for (const script of scripts) {
      const raw = await script.textContent()
      const parsed = JSON.parse(raw!)
      const list = Array.isArray(parsed) ? parsed : [parsed]
      for (const item of list) {
        if (item['@type']) allTypes.add(item['@type'])
      }
    }
    expect(allTypes.has('FAQPage')).toBe(true)
    expect(allTypes.has('BreadcrumbList')).toBe(true)
    expect(allTypes.has('ItemList')).toBe(true)
  })

  test('passes axe AAA (no high-severity violations)', async ({ page }) => {
    await page.goto('/demarches')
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
})
