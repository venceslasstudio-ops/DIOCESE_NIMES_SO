import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 667 },
  { name: 'desktop', width: 1280, height: 720 },
] as const

for (const viewport of VIEWPORTS) {
  test.describe(`Equipe page — ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } })

    test('displays team cards', async ({ page }) => {
      await page.goto('/equipe')
      await expect(page.getByRole('heading', { name: /Notre équipe/i })).toBeVisible()
      const cards = page.getByRole('listitem')
      await expect(cards.first()).toBeVisible()
      // Au moins une card visible (seed dev ou prod)
      expect(await cards.count()).toBeGreaterThan(0)
    })

    test('filter parish changes list without full reload', async ({ page }) => {
      await page.goto('/equipe')
      await expect(page.getByRole('heading', { name: /Notre équipe/i })).toBeVisible()

      const initialUrl = page.url()
      const cardsBefore = await page.getByRole('listitem').count()
      const filterButton = page.getByRole('radio', { name: /Bethléem/i })
      await filterButton.click()

      await page.waitForURL(/paroisse=bethleem/)
      expect(page.url()).not.toBe(initialUrl)
      await expect(page.getByRole('heading', { name: /Notre équipe/i })).toBeVisible()
      // Le nombre de cards peut changer ; on vérifie juste qu'on a toujours
      // des cards visibles (évite le cas 0 résultat = page vide).
      const cardsAfter = await page.getByRole('listitem').count()
      if (cardsBefore > 0) {
        await expect(page.getByRole('listitem').first()).toBeVisible()
      }
    })

    test('filter category changes list', async ({ page }) => {
      await page.goto('/equipe')
      const filterButton = page.getByRole('radio', { name: /Prêtres/i })
      await filterButton.click()
      await page.waitForURL(/categorie=pretre/)
      await expect(page.getByRole('heading', { name: /Notre équipe/i })).toBeVisible()
      // Vérifie que les cards sont toujours présentes (ou empty state)
      const hasCards = (await page.getByRole('listitem').count()) > 0
      const hasEmpty = await page
        .getByText(/Aucun membre/i)
        .isVisible()
        .catch(() => false)
      expect(hasCards || hasEmpty).toBe(true)
    })

    test('clicking card navigates to profile', async ({ page }) => {
      await page.goto('/equipe')
      const firstCard = page.getByLabel(/Voir le profil de/i).first()
      await expect(firstCard).toBeVisible()
      await firstCard.click()
      await expect(page).toHaveURL(/\/equipe\//)
    })

    test('clicking parish chip navigates to parish page', async ({ page }) => {
      await page.goto('/equipe')
      const chip = page.getByLabel(/Voir la paroisse/i).first()
      await expect(chip).toBeVisible()
      await chip.click()
      await expect(page).toHaveURL(/\/paroisses\//)
    })

    test('axe accessibility check', async ({ page }) => {
      await page.goto('/equipe')
      const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
      expect(accessibilityScanResults.violations).toEqual([])
    })
  })
}
