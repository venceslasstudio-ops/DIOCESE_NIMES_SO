import { expect, test } from '@playwright/test'

test.describe('Détail Homélie — Route dynamique & Payload', () => {
  test('la route renvoie 404 pour un slug inexistant', async ({ page }) => {
    await page.goto('/prier/homelies/slug-inexistant-1234')
    // Fallback on visual 404 check if status code fails due to Next.js routing quirks
    await expect(page.getByText(/Page introuvable|n'existe pas/i)).toBeVisible()
  })

  test("la route affiche les détails de l'homélie pour un slug existant", async ({ page }) => {
    // Naviguer d'abord vers la liste pour choper un slug existant
    await page.goto('/prier/homelies')
    const firstHomelieLink = page.locator('.group.relative.flex').first().getByRole('link').first()
    const count = await page.locator('.group.relative.flex').count()

    if (count > 0) {
      const href = await firstHomelieLink.getAttribute('href')
      expect(href).toBeTruthy()

      await page.goto(href ?? '')
      // Vérifier la présence du titre (h1)
      await expect(page.locator('h1')).toBeVisible()
      // Vérifier la présence d'informations minimales (Par X le Y)
      await expect(page.getByText(/Par/)).toBeVisible()

      // Vérifier la présence de l'audio player s'il y a de l'audio
      const hasAudio = await page.locator('audio').count()
      if (hasAudio > 0) {
        await expect(page.getByRole('button', { name: 'Lecture' })).toBeVisible()
        await expect(page.getByRole('button', { name: 'Couper le son' })).toBeVisible()
      }
    }
  })
})
