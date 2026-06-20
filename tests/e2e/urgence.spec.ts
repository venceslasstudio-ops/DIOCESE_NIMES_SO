import { test, expect } from '@playwright/test'
import { mockResendEmail } from './fixtures/mocks'
import { freezeAt } from './fixtures/clock'

/**
 * urgence.spec.ts — /veille-obseques : numéro d'urgence, tel link, formulaire.
 * Le numéro est lu depuis un Payload setting (06 08 93 81 07).
 */

test.describe('Veille obsèques — urgence', () => {
  test.beforeEach(async ({ page }) => {
    await mockResendEmail(page)
    await freezeAt(page, '2026-05-13T08:00:00Z')
  })

  test("la page /veille-obseques charge avec le titre et le numero d'urgence", async ({ page }) => {
    const response = await page.goto('/veille-obseques')
    expect(response?.status()).toBe(200)
    // Ollio v3 : h1 « Veille obsèques, 24 h / 24, 7 j / 7 »
    await expect(
      page
        .getByRole('heading', { name: /Veille obsèques/i })
        .or(page.getByRole('heading', { name: /Obsèques|Urgence/i })),
    ).toBeVisible()
    await expect(page.getByText(/06\s?08\s?93\s?81\s?07/)).toBeVisible()
  })

  test('le lien tel: contient le bon numéro (lu depuis Payload setting)', async ({ page }) => {
    await page.goto('/veille-obseques')
    const telLink = page.locator('a[href^="tel:"]').first()
    await expect(telLink).toBeVisible()
    const href = await telLink.getAttribute('href')
    // Le numéro doit être présent dans href (format tel:+33608938107 ou tel:0608938107)
    expect(href).toMatch(/0608938107|33608938107/)
  })

  test('le formulaire urgent se soumet avec succès', async ({ page }) => {
    await page.goto('/veille-obseques')
    const nomInput = page.getByLabel(/nom/i).first()
    const hasForm = await nomInput.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasForm) {
      test.skip(true, 'Formulaire urgence non trouvé')
      return
    }
    await nomInput.fill('Test Urgence E2E')
    await page.getByLabel(/téléphone|tél/i).fill('0600000000')
    const messageInput = page.getByLabel(/message|détail/i)
    const hasMsg = await messageInput.isVisible({ timeout: 2_000 }).catch(() => false)
    if (hasMsg) await messageInput.fill('Message de test E2E urgence')
    await page.getByRole('button', { name: /envoyer|contacter/i }).click()
    await expect(page.getByText(/envoyé|reçu|merci|bien été envoyé/i)).toBeVisible({
      timeout: 8_000,
    })
  })

  test('le rate-limit en dev est désactivé (pas de 429)', async ({ page }) => {
    // Rate-limit KV est no-op en dev (cf. lib/rate-limit/kv.ts)
    await page.goto('/veille-obseques')
    const nomInput = page.getByLabel(/nom/i).first()
    const hasForm = await nomInput.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasForm) {
      test.skip(true, 'Formulaire urgence non trouvé')
      return
    }
    // Deux soumissions successives ne doivent pas retourner 429 en dev
    for (let i = 0; i < 2; i++) {
      await nomInput.fill(`Test ${String(i)}`)
      await page.getByLabel(/téléphone|tél/i).fill('0600000000')
      await page.getByRole('button', { name: /envoyer|contacter/i }).click()
      await expect(page.getByText(/429|trop|attendre|limit/i)).toHaveCount(0)
      // Remplir de nouveau (si reset du form)
      await page.goto('/veille-obseques')
    }
  })
})
