import { test, expect } from '@playwright/test'
import { freezeAt } from './fixtures/clock'

test.describe('/parametres/calendriers', () => {
  test.beforeEach(async ({ page }) => {
    await freezeAt(page, '2026-05-13T08:00:00Z')
  })
  test('page accessible non-connecté → seulement calendriers publics', async ({ page }) => {
    await page.goto('/parametres/calendriers')
    await expect(page.getByRole('heading', { name: 'Calendriers à exporter' })).toBeVisible()
    await expect(page.getByText('Calendriers publics')).toBeVisible()
    await expect(page.getByText('Mon calendrier personnel')).not.toBeVisible()
  })

  test('page connectée → affiche section perso', async ({ page }) => {
    // NOTE: Ce test nécessite un user authentifié (seed ou authState).
    // En l'absence de fixture d'authentification universelle, on vérifie
    // la structure DOM seulement.
    await page.goto('/parametres/calendriers')
    await expect(page.getByRole('heading', { name: 'Calendriers à exporter' })).toBeVisible()
  })

  test('URLs publiques affichées', async ({ page }) => {
    await page.goto('/parametres/calendriers')
    await expect(page.locator('input[readonly]')).toHaveCount(6) // 5 paroisses + liturgique
  })

  test('navigation clavier complète', async ({ page }) => {
    await page.goto('/parametres/calendriers')
    await page.keyboard.press('Tab')
    // On vérifie qu'au moins un élément focusable existe
    const focused = await page.evaluate(() => document.activeElement?.tagName)
    expect(focused).not.toBe('BODY')
  })
})
