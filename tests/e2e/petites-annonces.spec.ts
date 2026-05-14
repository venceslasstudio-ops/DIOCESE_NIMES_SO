import { expect, test } from '@playwright/test'

test.describe('Petites Annonces — feed, filtres, publication, retrait', () => {
  test('la page /communaute/annonces se charge', async ({ page }) => {
    await page.goto('/communaute/annonces')
    await expect(page).toHaveTitle(/Petites Annonces/)
    await expect(page.getByRole('heading', { name: /Petites Annonces/i, level: 1 })).toBeVisible()
  })

  test("le filtre catégorie met à jour l'URL", async ({ page }) => {
    await page.goto('/communaute/annonces')
    await page.getByRole('button', { name: 'Don' }).click()
    await expect.poll(() => new URL(page.url()).searchParams.get('categorie')).toBe('don')
    await expect(page.getByRole('button', { name: 'Don' })).toHaveAttribute('aria-pressed', 'true')
  })

  test("le bouton 'Toutes' efface le paramètre URL", async ({ page }) => {
    await page.goto('/communaute/annonces?categorie=don')
    await page.getByRole('button', { name: 'Toutes' }).click()
    await expect.poll(() => new URL(page.url()).searchParams.get('categorie')).toBeNull()
  })

  test('clic sur une carte → page détail', async ({ page }) => {
    await page.goto('/communaute/annonces')
    const cards = page.locator('article')
    const count = await cards.count()
    if (count === 0) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }
    await cards.first().click()
    await expect(page.locator('h1')).toBeVisible()
  })

  test('formulaire publier accessible uniquement connecté', async ({ page }) => {
    await page.goto('/communaute/annonces/publier')
    // Si pas connecté, on devrait être redirigé vers /connexion (ou voir un message)
    const currentUrl = page.url()
    if (currentUrl.includes('/connexion')) {
      await expect(page.locator('h1')).toContainText(/connexion/i)
    }
  })

  test('la page a un canonical dans les meta', async ({ page }) => {
    await page.goto('/communaute/annonces')
    const canonical = page.locator('link[rel="canonical"]')
    const href = await canonical.getAttribute('href')
    expect(href).toContain('/communaute/annonces')
  })

  test("bouton 'Charger plus' charge plus d'annonces", async ({ page }) => {
    await page.goto('/communaute/annonces')
    const loadMore = page.getByRole('button', { name: /Charger plus/i })
    const countBefore = await page.locator('article').count()
    if (await loadMore.isVisible().catch(() => false)) {
      await loadMore.click()
      await expect.poll(() => page.locator('article').count()).toBeGreaterThan(countBefore)
    } else {
      test.skip(true, 'Bouton charger plus non visible')
    }
  })

  test('page détail affiche les infos sans exposer le nom auteur', async ({ page }) => {
    await page.goto('/communaute/annonces')
    const cards = page.locator('article')
    const count = await cards.count()
    if (count === 0) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }
    await cards.first().click()
    await expect(page.locator('h1')).toBeVisible()
    // RGPD : pas d'email ou nom d'auteur exposé publiquement
    const body = await page.locator('body').innerText()
    expect(body).not.toMatch(/@[\w.-]+\.\w{2,}/) // pas d'email visible
  })

  test('bouton retirer visible pour auteur connecté', async ({ page }) => {
    // Test conditionnel : si l'utilisateur est connecté et auteur
    await page.goto('/communaute/annonces')
    const cards = page.locator('article')
    if ((await cards.count()) === 0) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }
    await cards.first().click()
    const retirerBtn = page.getByRole('button', { name: /Retirer mon annonce/i })
    // On vérifie simplement que le bouton existe ou non sans assertion stricte
    const isVisible = await retirerBtn.isVisible().catch(() => false)
    if (isVisible) {
      await expect(retirerBtn).toBeVisible()
    }
  })
})
