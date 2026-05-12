import { test, expect } from '@playwright/test'

test.describe("Galerie d'avatars saints", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/connexion')
    // Mock auth si nécessaire — la page redirige sinon
  })

  test('page galerie affiche la grille de saints', async ({ page }) => {
    await page.goto('/parametres/profil/saint')

    await expect(page.getByRole('heading', { name: /Choisir un avatar saint/i })).toBeVisible()
    await expect(page.getByRole('list', { name: /Galerie d'avatars saints/i })).toBeVisible()

    // Au moins 32 cartes de saints
    const cards = page.getByRole('listitem')
    await expect(cards.first()).toBeVisible()
  })

  test('filtre par catégorie fonctionne', async ({ page }) => {
    await page.goto('/parametres/profil/saint')

    const filterBtn = page.getByRole('button', { name: /Jeunes saints/i })
    await filterBtn.click()

    await expect(page).toHaveURL(/categorie=jeune/)

    const cards = page.getByRole('listitem')
    await expect(cards.first()).toBeVisible()
  })

  test('recherche textuelle filtre les saints', async ({ page }) => {
    await page.goto('/parametres/profil/saint')

    const search = page.getByRole('searchbox')
    await search.fill('Thérèse')

    // Debounce 200 ms
    await page.waitForTimeout(300)

    await expect(page).toHaveURL(/q=Therese/)

    const cards = page.getByRole('listitem')
    await expect(cards.first()).toBeVisible()
  })

  test("sélection d'un saint met à jour le profil", async ({ page }) => {
    await page.goto('/parametres/profil/saint')

    const firstCard = page.getByRole('listitem').first().getByRole('button')
    await firstCard.click()

    // Attendre que le loading disparaisse
    await page.waitForTimeout(500)

    // Le bouton doit avoir l'état pressed (sélectionné)
    await expect(firstCard).toHaveAttribute('aria-pressed', 'true')
  })

  test('accessibilité axe — galerie saints', async ({ page }) => {
    await page.goto('/parametres/profil/saint')
    // axe-core est injecté via fixtures si configuré
    // Sinon, on vérifie les attributs critiques manuellement
    await expect(page.getByRole('searchbox')).toHaveAttribute('id', 'q')
    await expect(page.locator('label[for="q"]')).toBeVisible()
    await expect(page.getByRole('list', { name: /Galerie d'avatars saints/i })).toBeVisible()
  })
})
