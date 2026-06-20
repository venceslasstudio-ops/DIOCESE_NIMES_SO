import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// Ollio v3 : /equipe = EngagementHero (h1 « L'équipe ») + chips catégorie
// (liens ?categorie=…, aria-current sur l'actif) + grilles de PersonCard
// (liens « Voir le profil de … »). Le filtre par paroisse (radios) et les
// chips paroisse cliquables des cartes ont été retirés par la refonte.

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 667 },
  { name: 'desktop', width: 1280, height: 720 },
] as const

for (const viewport of VIEWPORTS) {
  test.describe(`Equipe page — ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } })

    test('displays team cards', async ({ page }) => {
      await page.goto('/equipe')
      await expect(page.getByRole('heading', { name: /L.équipe/i })).toBeVisible()
      const cards = page.getByRole('link', { name: /Voir le profil de/i })
      await expect(cards.first()).toBeVisible()
      // Au moins une card visible (seed dev ou prod)
      expect(await cards.count()).toBeGreaterThan(0)
    })

    test('filter category changes list', async ({ page }) => {
      await page.goto('/equipe')
      const chip = page.getByRole('link', { name: 'Prêtres' })
      await chip.click()
      await page.waitForURL(/categorie=pretre/)
      await expect(page.getByRole('heading', { name: /L.équipe/i })).toBeVisible()
      // Le chip actif est marqué aria-current
      await expect(page.getByRole('link', { name: 'Prêtres' })).toHaveAttribute(
        'aria-current',
        'page',
      )
      // Vérifie que les cards sont toujours présentes (ou empty state)
      const hasCards = (await page.getByRole('link', { name: /Voir le profil de/i }).count()) > 0
      const hasEmpty = await page
        .getByText(/Aucun membre/i)
        .isVisible()
        .catch(() => false)
      expect(hasCards || hasEmpty).toBe(true)
    })

    test('filter "Toutes" resets category', async ({ page }) => {
      await page.goto('/equipe?categorie=pretre')
      await page.getByRole('link', { name: 'Toutes' }).click()
      await page.waitForURL((url) => !url.search.includes('categorie='))
      await expect(page.getByRole('heading', { name: /L.équipe/i })).toBeVisible()
    })

    test('clicking card navigates to profile', async ({ page }) => {
      await page.goto('/equipe')
      const firstCard = page.getByRole('link', { name: /Voir le profil de/i }).first()
      await expect(firstCard).toBeVisible()
      await firstCard.click()
      await expect(page).toHaveURL(/\/equipe\/.+/)
    })

    test('axe accessibility check', async ({ page }) => {
      await page.goto('/equipe')
      const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
      expect(accessibilityScanResults.violations).toEqual([])
    })
  })
}
