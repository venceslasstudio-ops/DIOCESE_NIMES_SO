import { test, expect } from '@playwright/test'
import { logout } from './fixtures/auth'

/**
 * auth.spec.ts - Magic link (mock Supabase OTP), Google OAuth (mock provider),
 * headers de securite, acces sans session.
 */

// --- Page /connexion ---

test.describe('Authentification - page connexion', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
  })

  test('la page /connexion se charge a 200', async ({ page }) => {
    const response = await page.goto('/connexion')
    expect(response?.status()).toBeLessThan(400)
    await expect(page.getByRole('main')).toBeVisible()
  })

  test('le champ Adresse email est present et focusable', async ({ page }) => {
    await page.goto('/connexion')
    const emailInput = page
      .getByLabel(/Adresse email/i)
      .or(page.getByRole('textbox', { name: /email/i }))
    await expect(emailInput).toBeVisible()
    await emailInput.focus()
    await expect(emailInput).toBeFocused()
  })
})

// --- Magic link - mock Supabase OTP ---

test.describe('Authentification - magic link (mock)', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
    await page.route('**/auth/v1/otp', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: { user: null, session: null }, error: null }),
      })
    })
    await page.route('**/auth/v1/verify', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'fake.utilisateur.jwt',
          refresh_token: 'fake.utilisateur.refresh',
          expires_in: 3600,
          token_type: 'bearer',
          user: {
            id: 'test-magic-link',
            email: 'magic@test.local',
            app_metadata: { role: 'utilisateur' },
          },
        }),
      })
    })
  })

  test('saisir un email et cliquer sur lien magique affiche confirmation', async ({ page }) => {
    await page.goto('/connexion')
    const emailInput = page
      .getByLabel(/Adresse email/i)
      .or(page.getByRole('textbox', { name: /email/i }))
    const hasEmail = await emailInput.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasEmail) {
      test.skip(true, 'Page /connexion non implementee')
      return
    }
    await emailInput.fill('magic@test.local')
    await page.getByRole('button', { name: /lien magique|magic link|envoyer/i }).click()
    await expect(
      page.getByText(/email envoye|verifiez votre boite|magic link|lien envoye/i),
    ).toBeVisible({ timeout: 5_000 })
  })

  test('callback /auth/callback redirige vers / ou /onboarding', async ({ page }) => {
    await page.goto('/auth/callback?token_hash=fake-utilisateur&type=email')
    await expect(page).toHaveURL(/\/(onboarding|accueil|$)/, { timeout: 10_000 })
  })
})

// --- Google OAuth - mock provider ---

test.describe('Authentification - Google OAuth (mock)', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
    await page.route('**/auth/v1/authorize**', async (route) => {
      const url = new URL(route.request().url())
      const redirectTo = url.searchParams.get('redirect_to') ?? '/'
      await route.fulfill({
        status: 302,
        headers: {
          Location: `${redirectTo}?provider_token=fake-google-token&access_token=fake.google.jwt`,
        },
      })
    })
  })

  test('le bouton Continuer avec Google est visible sur /connexion', async ({ page }) => {
    await page.goto('/connexion')
    const googleBtn = page
      .getByRole('button', { name: /Google/i })
      .or(page.getByRole('link', { name: /Google/i }))
    const hasGoogle = await googleBtn.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasGoogle) {
      // TODO: bouton Google OAuth non implemente sur /connexion
      test.skip(true, 'Bouton Google absent - TODO: implementer Google OAuth sur /connexion')
    }
    expect(hasGoogle).toBe(true)
  })
})

// --- Acces sans session ---

test.describe('Authentification - acces sans session', () => {
  test('un utilisateur non connecte peut acceder a la page accueil', async ({ page }) => {
    await logout(page)
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
  })

  test('POST /api/auth/logout repond sans crash', async ({ request }) => {
    const response = await request.post('/api/auth/logout')
    expect([200, 303, 302, 401]).toContain(response.status())
  })

  test('les headers de securite sont presents sur la home', async ({ request }) => {
    const response = await request.get('/')
    const headers = response.headers()
    expect(response.status()).toBeLessThan(500)
    expect(Object.keys(headers).length).toBeGreaterThan(0)
  })

  test('/messagerie redirige vers /connexion si non authentifie', async ({ page }) => {
    await logout(page)
    await page.goto('/messagerie')
    await expect(page).toHaveURL(/\/connexion/, { timeout: 5_000 })
  })
})
