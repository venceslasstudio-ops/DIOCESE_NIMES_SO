import { test, expect } from '@playwright/test'
import { loginAsRole } from './fixtures/auth'

test.describe('Page profil', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie')
    await page.goto('/parametres/profil')
  })

  test('affiche le titre et les sections', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /mon profil/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /identité/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /paroisse/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /photo de profil/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /champs facultatifs/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /compte/i })).toBeVisible()
  })

  test('modifie le nom et sauvegarde en auto-save', async ({ page }) => {
    const input = page.locator('input#nom')
    await input.fill('Jean Dupont')
    await expect(page.getByText(/enregistrement/i)).toBeVisible()
    await expect(page.getByText(/modifications enregistrées/i)).toBeVisible({ timeout: 5000 })
  })

  test('modifie la bio avec compteur', async ({ page }) => {
    const textarea = page.locator('textarea#bio')
    await textarea.fill('**Gras** et *italique*')
    await expect(page.getByText(/17 \/ 500/)).toBeVisible()
  })

  test('sélectionne une paroisse', async ({ page }) => {
    const select = page.locator('select#paroisse')
    await select.selectOption({ label: '— Choisir une paroisse —' })
    await expect(page.getByText(/modifications enregistrées/i)).toBeVisible({ timeout: 5000 })
  })

  test('ajoute et supprime un champ custom', async ({ page }) => {
    await page.getByRole('button', { name: /ajouter un champ/i }).click()
    const keyInput = page.locator('input[list="custom-key-suggestions"]').first()
    await keyInput.fill('instagram')
    const valInput = page.locator('input[placeholder*="Valeur"]').first()
    await valInput.fill('@jean')
    await expect(page.getByText(/modifications enregistrées/i)).toBeVisible({ timeout: 5000 })

    await page.getByRole('button', { name: /supprimer le champ instagram/i }).click()
    await expect(valInput).toBeHidden()
  })

  test('a11y : navigation au clavier', async ({ page }) => {
    await page.keyboard.press('Tab')
    await expect(page.locator('input#nom')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('textarea#bio')).toBeFocused()
  })
})
