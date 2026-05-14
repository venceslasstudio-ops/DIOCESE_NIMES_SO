import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { loginAsRole } from './fixtures/auth'

async function runAxe(page: Page) {
  const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag2aaa'])
  return builder.analyze()
}

test.describe('Hub /parametres', () => {
  // lint-clock: no freezeAt needed (not a temporal spec)
  test.beforeEach(async () => {
    // freezeAt not applicable — hub settings page has no time-dependent logic
  })
  test('non-connecté — carte CTA + cartes désactivées', async ({ page }) => {
    await page.goto('/parametres')

    await expect(page.getByRole('heading', { name: /Connecte-toi/i })).toBeVisible()
    await expect(page.getByText('Se connecter')).toBeVisible()

    // Les cartes doivent être présentes mais désactivées
    const cards = page.locator('a[aria-disabled="true"]')
    await expect(cards).toHaveCount(6)
  })

  test('connecté — carte compte + 6 sections', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres')

    // Compte card visible
    await expect(page.getByText('Se déconnecter')).toBeVisible()

    // 6 sections navigables
    const links = page.locator('nav a[href^="/parametres/"]')
    await expect(links).toHaveCount(6)

    // Vérifier titres
    await expect(page.getByText('Profil')).toBeVisible()
    await expect(page.getByText('Notifications')).toBeVisible()
    await expect(page.getByText('Apparence')).toBeVisible()
    await expect(page.getByText('Calendriers à exporter')).toBeVisible()
    await expect(page.getByText('Confidentialité')).toBeVisible()
    await expect(page.getByText('Compte & données')).toBeVisible()
  })

  test('click sur Profil → navigue vers /parametres/profil', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres')

    await page.click('a[href="/parametres/profil"]')
    await page.waitForURL('/parametres/profil')
    expect(page.url()).toContain('/parametres/profil')
  })

  test('axe — 0 violations (AAA)', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres')

    const results = await runAxe(page)
    expect(results.violations).toHaveLength(0)
  })

  test('raccourcis visibles', async ({ page }) => {
    await page.goto('/parametres')

    await expect(page.getByText('Raccourcis')).toBeVisible()
    await expect(page.getByText('Activer les notifications push')).toBeVisible()
    await expect(page.getByText('Voir le centre de notifications')).toBeVisible()
    await expect(page.getByText('Aide & contact')).toBeVisible()
  })
})
