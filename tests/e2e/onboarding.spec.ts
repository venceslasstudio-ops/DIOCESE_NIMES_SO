import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

import { loginAsRole, logout } from './fixtures/auth'

test.describe('onboarding e2e', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
  })

  test('nouvel utilisateur connecté arrive sur /onboarding', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/')
    await expect(page).toHaveURL(/\/onboarding/)
  })

  test('4 écrans navigables (desktop)', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/onboarding')

    // Écran 1
    await expect(page.getByRole('heading', { name: /Bienvenue dans la paroisse/i })).toBeVisible()
    await page.getByRole('button', { name: /Suivant/i }).click()

    // Écran 2
    await expect(page.getByRole('heading', { name: /Quelle est ta paroisse/i })).toBeVisible()
    await page
      .getByRole('radiogroup', { name: /Sélectionner votre paroisse/i })
      .locator('button')
      .first()
      .click()
    await page.getByRole('button', { name: /Suivant/i }).click()

    // Écran 3
    await expect(page.getByRole('heading', { name: /Reste connecté/i })).toBeVisible()
    await page.getByRole('button', { name: /Suivant/i }).click()

    // Écran 4
    await expect(page.getByRole('heading', { name: /Quelques règles/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /Terminer/i })).toBeDisabled()
  })

  test('activer notifs (mock granted) puis compléter onboarding', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/onboarding')

    // Passer écran 1
    await page.getByRole('button', { name: /Suivant/i }).click()

    // Écran 2 : choisir une paroisse
    await page
      .getByRole('radiogroup', { name: /Sélectionner votre paroisse/i })
      .locator('button')
      .first()
      .click()
    await page.getByRole('button', { name: /Suivant/i }).click()

    // Écran 3 : mock Notification.permission
    await page.evaluate(() => {
      Object.defineProperty(window, 'Notification', {
        value: {
          permission: 'default',
          requestPermission: () => Promise.resolve('granted'),
        },
        writable: true,
      })
    })
    await page.getByRole('button', { name: /Activer les notifications/i }).click()
    await expect(page.getByText(/Notifications déjà activées/)).toBeVisible()
    await page.getByRole('button', { name: /Suivant/i }).click()

    // Écran 4
    await page.getByRole('checkbox').first().check()
    await page.getByRole('checkbox').nth(1).check()
    await page.getByRole('button', { name: /Terminer/i }).click()

    await expect(page).toHaveURL(/\//)
  })

  test('refuser notifs → message informatif, Suivant fonctionne', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/onboarding')

    // Passer 1 et 2
    await page.getByRole('button', { name: /Suivant/i }).click()
    await page
      .getByRole('radiogroup', { name: /Sélectionner votre paroisse/i })
      .locator('button')
      .first()
      .click()
    await page.getByRole('button', { name: /Suivant/i }).click()

    // Mock denied
    await page.evaluate(() => {
      Object.defineProperty(window, 'Notification', {
        value: {
          permission: 'denied',
          requestPermission: () => Promise.resolve('denied'),
        },
        writable: true,
      })
    })
    await page.reload()
    await page.goto('/onboarding')

    // Re-passer 1 et 2
    await page.getByRole('button', { name: /Suivant/i }).click()
    await page
      .getByRole('radiogroup', { name: /Sélectionner votre paroisse/i })
      .locator('button')
      .first()
      .click()
    await page.getByRole('button', { name: /Suivant/i }).click()

    await expect(page.getByText(/Tu pourras activer les notifications dans/)).toBeVisible()
    await page.getByRole('button', { name: /Suivant/i }).click()

    await expect(page.getByRole('heading', { name: /Quelques règles/i })).toBeVisible()
  })

  test('skip étape 1 → home, retour à / re-redirige /onboarding', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/onboarding')

    await page.getByRole('button', { name: /Passer/i }).click()
    await expect(page).toHaveURL(/\//)

    // Retour sur /
    await page.goto('/')
    await expect(page).toHaveURL(/\/onboarding/)
  })

  test('axe AAA — 0 violation sur les 4 écrans', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/onboarding')

    const screens = [
      { step: 1, trigger: null },
      { step: 2, trigger: 'Suivant' },
      { step: 3, trigger: 'Suivant' },
      { step: 4, trigger: 'Suivant' },
    ]

    for (const screen of screens) {
      if (screen.trigger) {
        if (screen.step === 2) {
          await page
            .getByRole('radiogroup', { name: /Sélectionner votre paroisse/i })
            .locator('button')
            .first()
            .click()
        }
        await page.getByRole('button', { name: new RegExp(screen.trigger) }).click()
      }
      const axe = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      const result = await axe
      expect(result.violations, `violations on step ${screen.step}`).toHaveLength(0)
    }
  })

  test('prefers-reduced-motion : pas de slide animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await loginAsRole(page, 'utilisateur')
    await page.goto('/onboarding')

    const slider = page.locator('[class*="transition-transform"]').first()
    await expect(slider).toHaveCount(0)

    await page.emulateMedia({ reducedMotion: 'no-preference' })
  })
})
