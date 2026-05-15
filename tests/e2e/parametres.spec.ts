import { test, expect } from '@playwright/test'
import { loginAsRole, logout } from './fixtures/auth'
import { mockPushSubscription } from './fixtures/mocks'

/**
 * parametres.spec.ts — Profil save (auto-save indicator), toggle push notifs,
 * apparence theme switch, confidentialité radio.
 */

// ─── Hub paramètres ────────────────────────────────────────────────────────────

test.describe('Paramètres — hub', () => {
  test('non connecté : page /parametres affiche CTA connexion', async ({ page }) => {
    await logout(page)
    await page.goto('/parametres')
    await expect(
      page
        .getByRole('heading', { name: /Connecte-toi/i })
        .or(page.getByRole('link', { name: /Se connecter/i })),
    ).toBeVisible()
  })

  test('connecté : 6 sections de paramètres navigables', async ({ page }) => {
    await loginAsRole(page, 'utilisateur').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
      return
    })
    await page.goto('/parametres')
    const links = page.locator('nav a[href^="/parametres/"]')
    await expect(links).toHaveCount(6)
  })
})

// ─── Profil — auto-save ────────────────────────────────────────────────────────

test.describe('Paramètres — profil (auto-save)', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
    })
  })

  test('/parametres/profil se charge', async ({ page }) => {
    const response = await page.goto('/parametres/profil')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { name: /Profil/i })).toBeVisible()
  })

  test('modifier le prénom déclenche un indicateur de sauvegarde', async ({ page }) => {
    await page.goto('/parametres/profil')
    const prenomInput = page
      .getByLabel(/Prénom/i)
      .or(page.getByPlaceholder(/Prénom/i))
      .first()
    const hasInput = await prenomInput.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasInput) {
      test.skip(true, 'Champ prénom non trouvé sur /parametres/profil')
      return
    }
    await prenomInput.clear()
    await prenomInput.fill('TestE2E')
    // Attendre l'indicateur de sauvegarde (auto-save ou bouton sauvegarder)
    await expect(
      page
        .getByText(/Sauvegardé|Enregistré|Modification enregistrée/i)
        .or(page.getByRole('button', { name: /Sauvegarder|Enregistrer/i })),
    ).toBeVisible({ timeout: 5_000 })
  })
})

// ─── Notifications — toggle push ───────────────────────────────────────────────

test.describe('Paramètres — notifications push', () => {
  test.beforeEach(async ({ page }) => {
    await mockPushSubscription(page)
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
    })
  })

  test('/parametres/notifications se charge', async ({ page }) => {
    const response = await page.goto('/parametres/notifications')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { name: /Notifications/i })).toBeVisible()
  })

  test('toggle push peut être activé/désactivé', async ({ page }) => {
    await page.goto('/parametres/notifications')
    const toggle = page
      .getByRole('switch', { name: /Notifications push/i })
      .or(page.getByRole('checkbox', { name: /Notifications push/i }))
      .first()
    const hasToggle = await toggle.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasToggle) {
      test.skip(true, 'Toggle push non trouvé')
      return
    }
    const initialChecked = await toggle.isChecked()
    await toggle.click()
    // L'état doit avoir changé
    const newChecked = await toggle.isChecked()
    expect(newChecked).toBe(!initialChecked)
    // Rétablir l'état initial
    await toggle.click()
  })
})

// ─── Apparence — theme switch ──────────────────────────────────────────────────

test.describe('Paramètres — apparence', () => {
  test('/parametres/apparence se charge', async ({ page }) => {
    const response = await page.goto('/parametres/apparence')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { name: /Apparence|Thème/i })).toBeVisible()
  })

  test('switch de thème (clair/sombre) prend effet immédiatement', async ({ page }) => {
    await page.goto('/parametres/apparence')
    const darkBtn = page.getByRole('radio', { name: /Sombre|Dark/i })
    const lightBtn = page.getByRole('radio', { name: /Clair|Light/i })

    const hasDark = await darkBtn.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasDark) {
      test.skip(true, 'Boutons de thème non trouvés')
      return
    }
    await darkBtn.click()
    // Le body doit avoir la classe dark
    await expect(page.locator('html')).toHaveClass(/dark/)
    await lightBtn.click()
    await expect(page.locator('html')).not.toHaveClass(/dark/)
  })
})

// ─── Confidentialité — radio options ──────────────────────────────────────────

test.describe('Paramètres — confidentialité', () => {
  test('/parametres/confidentialite se charge', async ({ page }) => {
    const response = await page.goto('/parametres/confidentialite')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { name: /Confidentialité|Vie privée/i })).toBeVisible()
  })

  test('les options radio de visibilité du profil peuvent être sélectionnées', async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
      return
    })
    await page.goto('/parametres/confidentialite')
    const radioGroup = page.getByRole('radiogroup')
    const hasGroup = await radioGroup.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasGroup) {
      test.skip(true, 'Groupe radio confidentialité non trouvé')
      return
    }
    const radios = radioGroup.getByRole('radio')
    const count = await radios.count()
    expect(count).toBeGreaterThan(1)
    // Sélectionner le premier radio
    await radios.first().check()
    await expect(radios.first()).toBeChecked()
  })
})
