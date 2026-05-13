/**
 * Story 8.3 — E2E : téléchargement de la feuille paroissiale depuis la page paroisse.
 *
 * Vérifie que le bouton de téléchargement est visible quand une feuille existe
 * et que le lien pointe vers le bon endpoint.
 */

import { test, expect } from '@playwright/test'

test.describe('Feuille paroissiale — page paroisse', () => {
  test('le bouton de téléchargement est visible et pointe vers /api/feuille/bethleem', async ({
    page,
  }) => {
    await page.goto('/paroisses/bethleem')

    const link = page.getByRole('link', { name: /Télécharger la feuille paroissiale/i })
    await expect(link).toBeVisible()

    const href = await link.getAttribute('href')
    expect(href).toMatch(/^\/api\/feuille\/bethleem/)
    expect(href).toContain('download=1')
  })

  test('le bouton "Lire" pointe vers le endpoint sans download=1', async ({ page }) => {
    await page.goto('/paroisses/bethleem')

    const link = page.getByRole('link', { name: /Lire/i }).first()
    await expect(link).toBeVisible()

    const href = await link.getAttribute('href')
    expect(href).toMatch(/^\/api\/feuille\/bethleem/)
    expect(href).not.toContain('download=1')
  })
})
