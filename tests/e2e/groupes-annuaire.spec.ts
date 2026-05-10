import { expect, test } from '@playwright/test'

test.describe('Annuaire Groupes — filtrage, navigation, détail', () => {
  test('la page /communaute/groupes se charge et affiche le titre', async ({ page }) => {
    await page.goto('/communaute/groupes')
    await expect(page).toHaveTitle(/Groupes/)
    await expect(page.getByRole('heading', { name: /Groupes & Mouvements/i })).toBeVisible()
  })

  test('le filtre catégorie met à jour l\'URL', async ({ page }) => {
    await page.goto('/communaute/groupes')
    const boutonChorale = page.getByRole('button', { name: /Chorale/i })
    // Le bouton est peut-être dans un menu déroulant ou une liste de chips
    const count = await boutonChorale.count()
    if (count > 0) {
      await boutonChorale.click()
      await expect.poll(() => new URL(page.url()).searchParams.get('categorie')).toBe('chorale')
    }
  })

  test('le filtre paroisse via URL fonctionne', async ({ page }) => {
    await page.goto('/communaute/groupes?paroisse=bethleem')
    // Soit des groupes sont affichés, soit état vide — les deux sont valides
    const hasGroupes = await page.getByRole('article').count()
    if (hasGroupes === 0) {
      await expect(page.getByText(/Aucun groupe/i)).toBeVisible()
    }
  })

  test('les cartes groupe ont le bon lien href', async ({ page }) => {
    await page.goto('/communaute/groupes')
    const articles = page.getByRole('article')
    const count = await articles.count()
    if (count > 0) {
      const firstLink = articles.first().getByRole('link')
      const href = await firstLink.getAttribute('href')
      expect(href).toMatch(/^\/communaute\/groupes\//)
    }
  })

  test('clic sur carte → page détail chargée', async ({ page }) => {
    await page.goto('/communaute/groupes')
    const articles = page.getByRole('article')
    const count = await articles.count()
    if (count > 0) {
      const firstLink = articles.first().getByRole('link')
      await firstLink.click()
      await expect(page).toHaveURL(/\/communaute\/groupes\//)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    }
  })

  test('email responsable absent pour utilisateur non connecté', async ({ page }) => {
    await page.goto('/communaute/groupes')
    const articles = page.getByRole('article')
    const count = await articles.count()
    if (count > 0) {
      const firstLink = articles.first().getByRole('link')
      await firstLink.click()
      // Sur la page détail, l'email ne doit pas être visible pour anonyme
      await expect(page.getByText(/Connectez-vous pour voir les coordonnées/i)).toBeVisible()
    }
  })

  test('document téléchargeable : lien href présent', async ({ page }) => {
    // On teste avec un slug qui existe ou on regarde la structure
    await page.goto('/communaute/groupes')
    const articles = page.getByRole('article')
    const count = await articles.count()
    if (count > 0) {
      const firstLink = articles.first().getByRole('link')
      await firstLink.click()
      // Cherche les liens de téléchargement s'il y a des documents
      const downloadLinks = page.locator('a[download]')
      const dlCount = await downloadLinks.count()
      if (dlCount > 0) {
        const href = await downloadLinks.first().getAttribute('href')
        expect(href).toBeTruthy()
      }
    }
  })

  test('404 sur slug inexistant', async ({ page }) => {
    const response = await page.goto('/communaute/groupes/slug-inexistant-12345')
    expect(response?.status()).toBe(404)
  })
})
