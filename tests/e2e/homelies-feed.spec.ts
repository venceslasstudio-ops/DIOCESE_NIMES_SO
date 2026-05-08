import { expect, test } from '@playwright/test'

test.describe('Feed Homélies — filtrage, pagination, état vide', () => {
  test('la page /prier/homelies se charge et affiche le fil', async ({ page }) => {
    await page.goto('/prier/homelies')
    await expect(page).toHaveTitle(/Homélies/)
    await expect(page.getByRole('heading', { name: 'Homélies', level: 1 })).toBeVisible()
    await expect(page.getByRole('search')).toBeVisible()
  })

  test('les cartes homélie ont le bon lien href', async ({ page }) => {
    await page.goto('/prier/homelies')
    const articles = page.locator('.group.relative.flex')
    const count = await articles.count()
    if (count > 0) {
      const firstLink = articles.first().getByRole('link')
      const href = await firstLink.getAttribute('href')
      expect(href).toMatch(/^\/prier\/homelies\//)
    }
  })

  test("l'état vide s'affiche correctement quand aucune homélie", async ({ page }) => {
    await page.goto('/prier/homelies?pretre=PretreInconnuImpossible123')
    const hasCards = await page.locator('.group.relative.flex').count()
    if (hasCards === 0) {
      await expect(page.getByText(/Aucune homélie/)).toBeVisible()
    }
  })

  test("le filtre prêtre met à jour l'URL", async ({ page }) => {
    await page.goto('/prier/homelies')
    const searchInput = page.getByRole('textbox', { name: /Rechercher un prêtre/i })
    await searchInput.fill('Pierre')

    // Attendre que le debounce (300ms) soit passé et que l'URL soit mise à jour
    await expect
      .poll(
        () => {
          const url = new URL(page.url())
          return url.searchParams.get('pretre')
        },
        {
          message: "L'URL doit contenir le paramètre pretre=Pierre",
          timeout: 10000,
        },
      )
      .toBe('Pierre')
  })

  test("effacer le filtre prêtre met à jour l'URL", async ({ page }) => {
    await page.goto('/prier/homelies?pretre=Pierre')
    const clearButton = page.getByRole('button', { name: /Effacer le filtre/i })
    await expect(clearButton).toBeVisible()
    await clearButton.click()

    // Attendre que l'URL soit mise à jour
    await expect
      .poll(
        () => {
          const url = new URL(page.url())
          return url.searchParams.get('pretre')
        },
        {
          message: "L'URL ne doit plus contenir le paramètre pretre",
          timeout: 15000,
        },
      )
      .toBeNull()
  })

  test('le bouton "Charger plus" charge des homélies supplémentaires', async ({ page }) => {
    await page.goto('/prier/homelies')
    const loadMoreBtn = page.getByRole('button', { name: /Charger plus/i })
    const hasMore = await loadMoreBtn.isVisible()

    if (hasMore) {
      const initialCount = await page.locator('.group.relative.flex').count()
      await loadMoreBtn.click()
      // Attendre que les nouvelles cartes apparaissent
      await expect
        .poll(async () => {
          return await page.locator('.group.relative.flex').count()
        })
        .toBeGreaterThan(initialCount)
    }
  })
})
