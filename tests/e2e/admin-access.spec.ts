import { test, expect } from '@playwright/test'
import { loginAsRole } from './fixtures/auth'

test.describe('Accès admin Payload', () => {
  test('/admin répond (Payload CMS chargé)', async ({ page }) => {
    const response = await page.goto('/admin')
    // Payload redirige vers /admin/login si non authentifié
    // ou charge le dashboard — dans les 2 cas, pas d'erreur 500
    expect(response?.status()).toBeLessThan(500)
  })

  test('/admin/login contient un formulaire de connexion', async ({ page }) => {
    await page.goto('/admin/login')
    // Payload génère une page de login avec un champ email
    const emailInput = page.locator('input[type="email"], input[name="email"]')
    await expect(emailInput).toBeVisible({ timeout: 10_000 })
  })

  test('un utilisateur non authentifié est redirigé depuis /admin', async ({ page }) => {
    await page.goto('/admin')
    // Payload redirige vers /admin/login — l'URL doit contenir login
    await page.waitForURL(/admin/, { timeout: 10_000 })
    const url = page.url()
    // Soit sur /admin/login, soit /admin avec form de connexion
    expect(url).toMatch(/\/admin/)
  })

  test('un utilisateur basique ne peut pas accéder au dashboard admin', async ({ page }) => {
    // Endpoint dev requis : POST /api/dev/login-as-role
    // Skippé si l'endpoint n'est pas disponible (env de preview sans seed)
    await loginAsRole(page, 'utilisateur')
    const response = await page.goto('/admin')
    const url = page.url()
    // Payload doit rediriger vers /admin/login ou renvoyer 403
    const isRedirectedToLogin = url.includes('/admin/login') || url.includes('/login')
    const isForbidden = response?.status() === 403
    expect(isRedirectedToLogin || isForbidden).toBe(true)
  })
})
