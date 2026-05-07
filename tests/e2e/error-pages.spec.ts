import { test, expect } from '@playwright/test'

test.describe("Pages d'erreur", () => {
  test("la page 404 s'affiche pour une URL inexistante", async ({ page }) => {
    const response = await page.goto('/cette-page-n-existe-vraiment-pas-du-tout')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: /introuvable|n'existe pas/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /accueil/i })).toBeVisible()
  })

  test('la page 404 contient le CTA sélecteur de paroisse', async ({ page }) => {
    await page.goto('/cette-page-n-existe-vraiment-pas-du-tout')
    await expect(page.getByRole('link', { name: /sélectionner une paroisse/i })).toBeVisible()
  })

  test("la page maintenance s'affiche sur /maintenance", async ({ page }) => {
    const response = await page.goto('/maintenance')
    // La page doit exister (200) et afficher le message maintenance
    expect(response?.status()).toBeLessThan(500)
    await expect(page.getByRole('heading', { name: /maintenance/i })).toBeVisible()
  })

  // Ce test nécessite un serveur avec Settings.enableMaintenance=true.
  // À activer manuellement ou via une fixture E2E dédiée (story 9.10).
  test.fixme('une URL arbitraire redirige vers /maintenance quand le flag est actif', async ({
    page,
  }) => {
    // 1. Activer Settings.enableMaintenance via l'admin Payload
    // 2. Visiter une URL non-bypass (ex. /)
    const response = await page.goto('/')
    expect(response?.url()).toContain('/maintenance')
    await expect(page.getByRole('heading', { name: /maintenance/i })).toBeVisible()
  })

  test('la page /paroisses/slug-invalide renvoie 404 avec message dédié', async ({ page }) => {
    const response = await page.goto('/paroisses/paroisse-qui-nexiste-pas')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: /paroisse/i })).toBeVisible()
    // Doit proposer les 5 paroisses
    await expect(page.getByText('Bethléem')).toBeVisible()
  })

  test('la page /paroisses/bethleem répond sans erreur', async ({ page }) => {
    const response = await page.goto('/paroisses/bethleem')
    expect(response?.status()).toBeLessThan(500)
  })
})
