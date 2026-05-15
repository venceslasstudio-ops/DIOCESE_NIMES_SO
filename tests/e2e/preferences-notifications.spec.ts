import { test, expect } from '@playwright/test'
import { loginAsRole } from './fixtures/auth'

test.describe('Préférences notifications /parametres/notifications', () => {
  test('page accessible et sections présentes', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres/notifications')

    await expect(page.getByRole('heading', { name: /Préférences de notification/i })).toBeVisible()
    await expect(page.getByText('Par type d’événement')).toBeVisible()
    await expect(page.getByText('Par paroisse')).toBeVisible()
    await expect(page.getByText('Email digest hebdomadaire')).toBeVisible()
    await expect(page.getByText('Heures silencieuses')).toBeVisible()
  })

  test('toggle un switch déclenche auto-save', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres/notifications')

    const firstSwitch = page.locator('button[role="switch"]').first()
    await expect(firstSwitch).toBeVisible()

    const initialState = await firstSwitch.getAttribute('aria-checked')
    await firstSwitch.click()

    // Attendre l'indicateur de sauvegarde
    await expect(page.getByText('Enregistrement…')).toBeVisible()
    await expect(page.getByText('Modifications enregistrées')).toBeVisible({ timeout: 5000 })

    // Vérifier que le switch a basculé
    const newState = await firstSwitch.getAttribute('aria-checked')
    expect(newState).not.toBe(initialState)
  })

  test('reload conserve l’état', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres/notifications')

    const firstSwitch = page.locator('button[role="switch"]').first()
    await expect(firstSwitch).toBeVisible()
    const stateAfterLoad = await firstSwitch.getAttribute('aria-checked')

    await firstSwitch.click()
    await expect(page.getByText('Modifications enregistrées')).toBeVisible({ timeout: 5000 })

    await page.reload()
    await expect(firstSwitch).toBeVisible()
    const stateAfterReload = await firstSwitch.getAttribute('aria-checked')
    expect(stateAfterReload).toBe(stateAfterLoad === 'true' ? 'false' : 'true')
  })

  test('quiet hours pickers fonctionnent', async ({ page }) => {
    await loginAsRole(page, 'utilisateur')
    await page.goto('/parametres/notifications')

    const quietToggle = page
      .locator('button[role="switch"]')
      .filter({ hasText: /Activer les heures silencieuses/i })
    // The quiet toggle is part of the quiet hours section; find by label
    const quietSection = page.locator('section', { hasText: 'Heures silencieuses' })
    await expect(quietSection).toBeVisible()

    const quietSwitch = quietSection.locator('button[role="switch"]').first()
    await quietSwitch.click()

    const timePickers = quietSection.locator('input[type="time"]')
    await expect(timePickers.first()).toBeVisible()
    await expect(timePickers.nth(1)).toBeVisible()
  })
})
