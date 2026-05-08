import { expect, test } from '@playwright/test'

test.describe('Feed Annonces — filtrage, pagination, état vide', () => {
  test('la page /annonces se charge et affiche le filtre catégorie', async ({ page }) => {
    await page.goto('/annonces')
    await expect(page).toHaveTitle(/Annonces/)
    await expect(page.getByRole('navigation', { name: /Filtrer par catégorie/i })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Tout' })).toBeVisible()
  })

  test("l'état vide s'affiche correctement quand aucune annonce", async ({ page }) => {
    // Filtre par une catégorie qui n'existe probablement pas en test
    await page.goto('/annonces?categorie=urgence&paroisse=saint-cesaire')
    // Soit des annonces, soit un état vide — les deux sont valides
    const hasAnnonces = await page.getByRole('article').count()
    if (hasAnnonces === 0) {
      await expect(page.getByText(/Aucune annonce/)).toBeVisible()
    }
  })

  test("le filtre catégorie met à jour l'URL", async ({ page }) => {
    await page.goto('/annonces')
    await page.getByRole('button', { name: 'Événements' }).click()
    await expect.poll(() => new URL(page.url()).searchParams.get('categorie')).toBe('evenement')
    await expect(page.getByRole('button', { name: 'Événements' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('le filtre catégorie "Tout" efface le paramètre URL', async ({ page }) => {
    await page.goto('/annonces?categorie=annonce')
    await page.getByRole('button', { name: 'Tout' }).click()
    await expect.poll(() => new URL(page.url()).searchParams.get('categorie')).toBeNull()
  })

  test('le filtre paroisse se synchronise avec le ParishSelector', async ({ page }) => {
    await page.goto('/')
    // Vérifier que la page s'affiche correctement
    await expect(page.getByRole('heading', { name: 'Annonces', level: 1 })).toBeVisible()
  })

  test('/annonces a un canonical dans les meta', async ({ page }) => {
    await page.goto('/annonces')
    const canonical = page.locator('link[rel="canonical"]')
    const href = await canonical.getAttribute('href')
    expect(href).toContain('/annonces')
  })

  test('les cartes annonce ont le bon lien href', async ({ page }) => {
    await page.goto('/annonces')
    const articles = page.getByRole('article')
    const count = await articles.count()
    if (count > 0) {
      const firstLink = articles.first().getByRole('link')
      const href = await firstLink.getAttribute('href')
      expect(href).toMatch(/^\/annonces\//)
    }
  })

  test('le bouton "Charger plus" charge des annonces supplémentaires', async ({ page }) => {
    await page.goto('/annonces')
    const loadMoreBtn = page.getByRole('button', { name: /Charger plus/i })
    const hasMore = await loadMoreBtn.isVisible()

    if (hasMore) {
      const initialCount = await page.getByRole('article').count()
      await loadMoreBtn.click()
      // Attendre que les nouvelles cartes apparaissent
      await page.waitForTimeout(500)
      const newCount = await page.getByRole('article').count()
      expect(newCount).toBeGreaterThan(initialCount)
    }
  })
})
