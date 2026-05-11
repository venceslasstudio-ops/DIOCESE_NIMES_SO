import { test, expect } from '@playwright/test'

const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const FACEBOOK_IAB_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBDV/iPhone14,3;FBMD/iPhone;FBSN/iOS;FBSV/17.0;FBSS/3;FBID/phone;FBLC/fr_FR;FBOP/5]'

// ─── iOS Safari (non-standalone) ─────────────────────────────────────────────

test.describe('iOS Install Prompt — iOS Safari non-standalone', () => {
  test.use({
    userAgent: IOS_UA,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })

  test('le prompt est visible', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('region', { name: "Installer l'application" }),
    ).toBeVisible({ timeout: 5000 })
  })

  test('dismiss → prompt invisible + cookie posé', async ({ page }) => {
    await page.goto('/')
    const prompt = page.getByRole('region', { name: "Installer l'application" })
    await expect(prompt).toBeVisible({ timeout: 5000 })

    await page.getByRole('button', { name: "Fermer le bandeau d'installation" }).click()
    await expect(prompt).not.toBeVisible()

    // Cookie must be set
    const cookies = await page.context().cookies()
    const dismissCookie = cookies.find((c) => c.name === 'iosInstallPromptDismissedAt')
    expect(dismissCookie).toBeDefined()
  })

  test('clic "Voir comment" → dialog tutorial ouvert', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('region', { name: "Installer l'application" }),
    ).toBeVisible({ timeout: 5000 })

    await page.getByRole('button', { name: 'Voir comment' }).click()
    await expect(page.getByRole('dialog', { name: "Comment installer l'app" })).toBeVisible()
  })

  test('ESC ferme le tutorial dialog', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Voir comment' }).click()
    const dialog = page.getByRole('dialog', { name: "Comment installer l'app" })
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
  })

  test('clic "Digest email" → dialog digest ouvert', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('region', { name: "Installer l'application" }),
    ).toBeVisible({ timeout: 5000 })

    await page.getByRole('button', { name: 'Digest email' }).click()
    await expect(
      page.getByRole('dialog', { name: 'Recevoir le digest hebdomadaire' }),
    ).toBeVisible()
  })

  test('reload après dismiss → prompt invisible (cookie respecté)', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('region', { name: "Installer l'application" }),
    ).toBeVisible({ timeout: 5000 })

    // Set the dismiss cookie manually to simulate a previous dismiss
    await page.context().addCookies([
      {
        name: 'iosInstallPromptDismissedAt',
        value: new Date().toISOString(),
        domain: 'localhost',
        path: '/',
      },
    ])

    await page.reload()
    // prompt should not appear (cooldown active, visit count < 5)
    await page.waitForTimeout(1000)
    await expect(
      page.getByRole('region', { name: "Installer l'application" }),
    ).not.toBeVisible()
  })
})

// ─── iOS PWA standalone — prompt absent ──────────────────────────────────────

test.describe('iOS Install Prompt — standalone mode', () => {
  test.use({
    userAgent: IOS_UA,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })

  test('pas de prompt en mode standalone (display-mode override)', async ({ page }) => {
    // Override matchMedia to report standalone
    await page.addInitScript(() => {
      const orig = window.matchMedia.bind(window)
      window.matchMedia = (query: string) => {
        const mql = orig(query)
        if (query === '(display-mode: standalone)') {
          Object.defineProperty(mql, 'matches', { get: () => true, configurable: true })
        }
        return mql
      }
    })

    await page.goto('/')
    await page.waitForTimeout(1000)
    await expect(
      page.getByRole('region', { name: "Installer l'application" }),
    ).not.toBeVisible()
  })
})

// ─── In-app browser warning ───────────────────────────────────────────────────

test.describe('In-App Browser Warning — Facebook IAB', () => {
  test.use({
    userAgent: FACEBOOK_IAB_UA,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })

  test('affiche le bandeau IAB, pas le prompt install', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.getByRole('region', { name: 'Avertissement navigateur intégré' }),
    ).toBeVisible({ timeout: 5000 })
    // Install prompt must NOT show for IAB
    await expect(
      page.getByRole('region', { name: "Installer l'application" }),
    ).not.toBeVisible()
  })

  test('dismiss du bandeau IAB → disparaît', async ({ page }) => {
    await page.goto('/')
    const warning = page.getByRole('region', { name: 'Avertissement navigateur intégré' })
    await expect(warning).toBeVisible({ timeout: 5000 })
    await page.getByRole('button', { name: 'Fermer le message' }).click()
    await expect(warning).not.toBeVisible()
  })
})

// ─── Non-iOS — aucun prompt ───────────────────────────────────────────────────

test.describe('Pas de prompt sur Android/Desktop', () => {
  test('Android Chrome — ni prompt iOS ni bandeau IAB', async ({ page }) => {
    // Default UA is Desktop Chrome — neither iOS nor IAB
    await page.goto('/')
    await page.waitForTimeout(500)
    await expect(
      page.getByRole('region', { name: "Installer l'application" }),
    ).not.toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Avertissement navigateur intégré' }),
    ).not.toBeVisible()
  })
})
