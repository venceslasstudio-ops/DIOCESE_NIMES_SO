import { expect, test } from '@playwright/test'

test.describe('ParishDropdown — sélecteur paroisse de la top bar', () => {
  test('sélection met à jour URL ?paroisse= et persiste à la navigation', async ({ page }) => {
    await page.goto('/')

    // Le dropdown vit dans la top bar (remplace la rangée de pilules, Ollio v2)
    const trigger = page.getByRole('button', { name: /Paroisse :/i })
    await expect(trigger).toBeVisible()
    await trigger.click()

    const listbox = page.getByRole('listbox', { name: /Choisir une paroisse/i })
    await expect(listbox).toBeVisible()

    // Sélectionner Bethléem (présent au seed)
    await listbox.getByRole('option', { name: /Bethléem/i }).click()

    await expect.poll(() => new URL(page.url()).searchParams.get('paroisse')).toBe('bethleem')
    await expect(page.getByRole('button', { name: /Paroisse : Bethléem/i })).toBeVisible()

    // Naviguer vers une autre route et vérifier la persistance
    await page.goto('/communaute')
    await expect(page.getByRole('button', { name: /Paroisse : Bethléem/i })).toBeVisible()

    const stored = await page.evaluate(() => localStorage.getItem('selected_paroisse'))
    expect(stored).toBe('bethleem')
  })

  test("slug invalide dans l'URL est ignoré silencieusement", async ({ page }) => {
    await page.goto('/?paroisse=__inexistant__')
    await expect(
      page.getByRole('button', { name: /Paroisse : Toutes les paroisses/i }),
    ).toBeVisible()
  })
})
