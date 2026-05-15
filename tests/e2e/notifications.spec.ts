import { expect, test } from '@playwright/test'

test.describe('Centre de notifications', () => {
  test('/notifications affiche la page ou l’état de connexion sans erreur serveur', async ({
    page,
  }) => {
    const response = await page.goto('/notifications')
    expect(response?.status()).toBeLessThan(500)
    await expect(page.getByRole('heading', { name: /notifications/i })).toBeVisible()
  })

  test('les filtres Toutes / Non lues sont accessibles et synchronisent l’URL si connecté', async ({
    page,
  }) => {
    await page.goto('/notifications')
    const nonLues = page.getByRole('tab', { name: /Non lues/i })

    if (await nonLues.isVisible()) {
      await nonLues.click()
      await expect.poll(() => new URL(page.url()).searchParams.get('filter')).toBe('unread')
      await expect(nonLues).toHaveAttribute('aria-selected', 'true')
    }
  })

  test('le badge navbar ne casse pas le rendu de navigation', async ({ page }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation')
    await expect(nav).toBeVisible()
    await expect(page.getByRole('link', { name: /Notifications/i })).toBeVisible()
  })
})
