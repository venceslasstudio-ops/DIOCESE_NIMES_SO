import { test, expect } from '@playwright/test'

/**
 * Vérifie que les pages non publiques renvoient bien
 * <meta name="robots" content="noindex, nofollow">.
 *
 * L'injection effective de cette balise dépend de la story 7.5
 * (Schema.org + meta tags). Les assertions ci-dessous sont donc
 * passées en `test.fixme` tant que 7.5 n'est pas mergée — elles
 * seront activées dès que le layout root injecte la balise robots
 * conditionnelle pour les routes privées listées dans story 7.4 AC-3.
 */

const PRIVATE_PAGES = [
  '/connexion',
  '/onboarding',
  '/parametres/profil',
  '/parametres/notifications',
  '/notifications',
]

test.describe('noindex coverage (private pages)', () => {
  for (const path of PRIVATE_PAGES) {
    test.fixme(`${path} expose <meta robots="noindex, nofollow">`, async ({ page }) => {
      const response = await page.goto(path)
      expect(response?.status()).toBeLessThan(500)

      const robots = await page.locator('meta[name="robots"]').first().getAttribute('content')
      expect(robots).toContain('noindex')
      expect(robots).toContain('nofollow')
    })
  }
})
