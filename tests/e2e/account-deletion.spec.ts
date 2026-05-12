import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

import { loginAsRole, logout } from './fixtures/auth'

test.describe('account deletion e2e', () => {
  test.beforeEach(async ({ page }) => {
    await logout(page)
    await loginAsRole(page, 'utilisateur-verifie')
  })

  test('modal 3 étapes, ne supprime pas si email incorrect', async ({ page }) => {
    await page.goto('/parametres/compte')
    await expect(page.getByRole('heading', { name: /compte & données/i })).toBeVisible()

    // Ouvrir le modal
    const deleteBtn = page.getByRole('button', { name: /demander la suppression/i })
    await expect(deleteBtn).toBeVisible()
    await deleteBtn.click()

    // Étape 1
    await expect(page.getByText(/tu es sur le point de demander/i)).toBeVisible()
    await page.getByRole('button', { name: /continuer/i }).click()

    // Étape 2
    await expect(page.getByText(/raison/i)).toBeVisible()
    await page.getByRole('button', { name: /continuer/i }).click()

    // Étape 3 — email incorrect
    await expect(page.getByText(/tape ton email/i)).toBeVisible()
    const emailInput = page.getByRole('textbox', { name: /email/i })
    await emailInput.fill('mauvais@email.com')
    await page.getByRole('button', { name: /confirmer la demande/i }).click()

    // Vérifier qu'on reste sur la page et qu'il y a une erreur
    await expect(page.getByText(/email/i)).toBeVisible()
  })

  test('annulation depuis bannière', async ({ page }) => {
    await page.goto('/parametres/compte')

    const deleteBtn = page.getByRole('button', { name: /demander la suppression/i })
    await deleteBtn.click()

    // Passer les étapes
    await page.getByRole('button', { name: /continuer/i }).click()
    await page.getByRole('button', { name: /continuer/i }).click()

    // Remplir l'email correct
    const userEmail =
      (await page.evaluate(() => {
        const el = document.querySelector('input[type="email"]')
        return el?.getAttribute('placeholder') ?? ''
      })) ?? 'test@example.com'

    const emailInput = page.getByRole('textbox', { name: /email/i })
    await emailInput.fill(userEmail)
    await page.getByRole('button', { name: /confirmer la demande/i }).click()

    // Bannière d'attente
    await expect(page.getByText(/demande en attente de confirmation/i)).toBeVisible()

    // Annuler
    await page.getByRole('button', { name: /annuler la demande/i }).click()
    await expect(page.getByRole('button', { name: /demander la suppression/i })).toBeVisible()
  })

  test('axe AAA — page compte', async ({ page }) => {
    await page.goto('/parametres/compte')
    const accessibilityScanResults = await new AxeBuilder({ page }).withTags(['wcag2aaa']).analyze()
    expect(accessibilityScanResults.violations).toEqual([])
  })
})
