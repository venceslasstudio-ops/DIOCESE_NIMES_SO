import { expect, test } from '@playwright/test'

test.describe('ParishSelector — sélecteur paroisse persistant', () => {
  test('sélection pilule met à jour URL ?paroisse= et persiste à la navigation', async ({
    page,
  }) => {
    await page.goto('/')

    const tablist = page.getByRole('tablist', { name: /Sélecteur de paroisse/i })
    await expect(tablist).toBeVisible()

    // Cliquer sur la pilule Bethléem (présent au seed)
    const bethleem = page.getByRole('tab', { name: /Paroisse Bethléem/i })
    await bethleem.click()

    await expect.poll(() => new URL(page.url()).searchParams.get('paroisse')).toBe('bethleem')
    await expect(bethleem).toHaveAttribute('aria-selected', 'true')

    // Naviguer vers une autre route et vérifier la persistance
    await page.goto('/communaute')
    const stillActive = page.getByRole('tab', { name: /Paroisse Bethléem/i })
    await expect(stillActive).toHaveAttribute('aria-selected', 'true')

    const stored = await page.evaluate(() => localStorage.getItem('selected_paroisse'))
    expect(stored).toBe('bethleem')
  })

  test("slug invalide dans l'URL est ignoré silencieusement", async ({ page }) => {
    await page.goto('/?paroisse=__inexistant__')
    const allTab = page.getByRole('tab', { name: /Paroisse Toutes/i })
    await expect(allTab).toBeVisible()
    await expect(allTab).toHaveAttribute('aria-selected', 'true')
  })
})
