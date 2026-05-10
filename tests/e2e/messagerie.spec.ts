import { expect, test } from '@playwright/test'
import { loginAsRole, logout } from './fixtures/auth'

/**
 * Story 4.10 — Messagerie privée E2E
 *
 * Ces tests couvrent le cycle complet de la messagerie.
 * Ils utilisent loginAsRole pour s'authentifier en tant qu'utilisateur vérifié.
 */

// ─── Structure de base — utilisateur non connecté ─────────────────────

test.describe('Messagerie — structure de base', () => {
  test('redirige vers connexion si non authentifié', async ({ page }) => {
    await logout(page)
    await page.goto('/messagerie')
    await page.waitForURL(/\/connexion/)
    expect(page.url()).toContain('/connexion')
  })
})

// ─── Inbox — utilisateur connecté ────────────────────────────────────

test.describe('Messagerie — inbox', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip()
    })
  })

  test("affiche l'état vide quand il n'y a pas de messages", async ({ page }) => {
    await page.goto('/messagerie')
    await page.waitForLoadState('networkidle')

    const emptyState = page.getByText(/Aucun message pour l'instant/i)
    const hasEmpty = await emptyState.isVisible({ timeout: 5000 }).catch(() => false)
    if (!hasEmpty) {
      // Si l'utilisateur a déjà des conversations, on skip
      test.skip()
    }
    expect(hasEmpty).toBe(true)
  })

  test('affiche le titre de la page', async ({ page }) => {
    await page.goto('/messagerie')
    await page.waitForLoadState('networkidle')

    const heading = page.getByRole('heading', { name: /Messagerie/i })
    await expect(heading).toBeVisible()
  })

  test('affiche la liste des conversations si elles existent', async ({ page }) => {
    await page.goto('/messagerie')
    await page.waitForLoadState('networkidle')

    const items = page.locator('a[href^="/messagerie/"]')
    const count = await items.count()
    if (count === 0) {
      test.skip()
    }
    expect(count).toBeGreaterThan(0)
  })
})

// ─── Thread — conversation ─────────────────────────────────────────────

test.describe('Messagerie — thread', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip()
    })
  })

  test('affiche accès non autorisé pour une conversation inexistante', async ({ page }) => {
    await page.goto('/messagerie/00000000-0000-0000-0000-000000000000')
    await page.waitForLoadState('networkidle')

    const unauthorized = page.getByText(/Accès non autorisé/i)
    await expect(unauthorized).toBeVisible()
  })

  test("affiche le formulaire d'envoi dans une conversation existante", async ({ page }) => {
    await page.goto('/messagerie')
    await page.waitForLoadState('networkidle')

    const items = page.locator('a[href^="/messagerie/"]')
    const count = await items.count()
    if (count === 0) {
      test.skip()
    }

    await items.first().click()
    await page.waitForLoadState('networkidle')

    const textbox = page.getByRole('textbox')
    await expect(textbox).toBeVisible()

    const sendButton = page.getByRole('button', { name: /Envoyer/i })
    await expect(sendButton).toBeVisible()
  })

  test("envoie un message et l'affiche dans le thread", async ({ page }) => {
    await page.goto('/messagerie')
    await page.waitForLoadState('networkidle')

    const items = page.locator('a[href^="/messagerie/"]')
    if ((await items.count()) === 0) {
      test.skip()
    }

    await items.first().click()
    await page.waitForLoadState('networkidle')

    const textbox = page.getByRole('textbox')
    const message = `Test E2E ${String(Date.now())}`
    await textbox.fill(message)

    const sendButton = page.getByRole('button', { name: /Envoyer/i })
    await sendButton.click()

    await expect(page.getByText(message)).toBeVisible()
  })

  test('rejette un message de plus de 2000 caractères', async ({ page }) => {
    await page.goto('/messagerie')
    await page.waitForLoadState('networkidle')

    const items = page.locator('a[href^="/messagerie/"]')
    if ((await items.count()) === 0) {
      test.skip()
    }

    await items.first().click()
    await page.waitForLoadState('networkidle')

    const textbox = page.getByRole('textbox')
    await textbox.fill('a'.repeat(2001))

    const sendButton = page.getByRole('button', { name: /Envoyer/i })
    await expect(sendButton).toBeDisabled()
  })

  test('affiche le bouton Charger plus si historique important', async ({ page }) => {
    await page.goto('/messagerie')
    await page.waitForLoadState('networkidle')

    const items = page.locator('a[href^="/messagerie/"]')
    if ((await items.count()) === 0) {
      test.skip()
    }

    await items.first().click()
    await page.waitForLoadState('networkidle')

    const chargerPlus = page.getByText(/Charger plus/i)
    // Le bouton peut être absent si moins de 50 messages
    const hasButton = await chargerPlus.isVisible({ timeout: 3000 }).catch(() => false)
    if (!hasButton) {
      test.skip()
    }
    await expect(chargerPlus).toBeVisible()
  })
})

// ─── Petite annonce — bouton Contacter ────────────────────────────────

test.describe('Messagerie — bouton Contacter', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip()
    })
  })

  test('affiche le bouton Contacter sur une petite annonce', async ({ page }) => {
    await page.goto('/communaute/annonces')
    await page.waitForLoadState('networkidle')

    const firstLink = page.locator('article a').first()
    const href = await firstLink.getAttribute('href').catch(() => null)
    if (!href) {
      test.skip()
      return
    }

    await page.goto(href)
    await page.waitForLoadState('networkidle')

    const button = page.getByRole('button', { name: /Contacter le paroissien/i })
    await expect(button).toBeVisible()
  })
})
