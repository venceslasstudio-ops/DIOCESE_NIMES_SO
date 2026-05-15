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
      test.skip(true, 'Endpoint login dev non disponible')
    })
  })

  test("affiche l'état vide quand il n'y a pas de messages", async ({ page }) => {
    await page.goto('/messagerie')
    await expect(page.getByRole('heading', { name: /Messagerie/i })).toBeVisible()

    const emptyState = page.getByText(/Aucun message pour l'instant/i)
    const hasEmpty = await emptyState.isVisible({ timeout: 5000 }).catch(() => false)
    if (!hasEmpty) {
      // Si l'utilisateur a déjà des conversations, on skip
      test.skip(true, 'Conversations existantes — état vide non testable')
    }
    expect(hasEmpty).toBe(true)
  })

  test('affiche le titre de la page', async ({ page }) => {
    await page.goto('/messagerie')
    const heading = page.getByRole('heading', { name: /Messagerie/i })
    await expect(heading).toBeVisible()
  })

  test('affiche la liste des conversations si elles existent', async ({ page }) => {
    await page.goto('/messagerie')
    await expect(page.getByRole('heading', { name: /Messagerie/i })).toBeVisible()

    const items = page.locator('a[href^="/messagerie/"]')
    const count = await items.count()
    if (count === 0) {
      test.skip(true, 'Aucune conversation disponible')
    }
    expect(count).toBeGreaterThan(0)
  })
})

// ─── Thread — conversation ─────────────────────────────────────────────

test.describe('Messagerie — thread', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
    })
  })

  test('affiche accès non autorisé pour une conversation inexistante', async ({ page }) => {
    await page.goto('/messagerie/00000000-0000-0000-0000-000000000000')
    const unauthorized = page.getByText(/Accès non autorisé/i)
    await expect(unauthorized).toBeVisible()
  })

  test("affiche le formulaire d'envoi dans une conversation existante", async ({ page }) => {
    await page.goto('/messagerie')
    await expect(page.getByRole('heading', { name: /Messagerie/i })).toBeVisible()

    const items = page.locator('a[href^="/messagerie/"]')
    const count = await items.count()
    if (count === 0) {
      test.skip(true, 'Aucune conversation disponible')
    }

    await items.first().click()
    const textbox = page.getByRole('textbox')
    await expect(textbox).toBeVisible()

    const sendButton = page.getByRole('button', { name: /Envoyer/i })
    await expect(sendButton).toBeVisible()
  })

  test("envoie un message et l'affiche dans le thread", async ({ page }) => {
    await page.goto('/messagerie')
    await expect(page.getByRole('heading', { name: /Messagerie/i })).toBeVisible()

    const items = page.locator('a[href^="/messagerie/"]')
    if ((await items.count()) === 0) {
      test.skip(true, 'Aucune conversation disponible')
    }

    await items.first().click()
    const textbox = page.getByRole('textbox')
    const message = `Test E2E ${String(Date.now())}`
    await textbox.fill(message)

    const sendButton = page.getByRole('button', { name: /Envoyer/i })
    await sendButton.click()

    await expect(page.getByText(message)).toBeVisible()
  })

  test('rejette un message de plus de 2000 caractères', async ({ page }) => {
    await page.goto('/messagerie')
    await expect(page.getByRole('heading', { name: /Messagerie/i })).toBeVisible()

    const items = page.locator('a[href^="/messagerie/"]')
    if ((await items.count()) === 0) {
      test.skip(true, 'Aucune conversation disponible')
    }

    await items.first().click()
    const textbox = page.getByRole('textbox')
    await textbox.fill('a'.repeat(2001))

    const sendButton = page.getByRole('button', { name: /Envoyer/i })
    await expect(sendButton).toBeDisabled()
  })

  test('affiche le bouton Charger plus si historique important', async ({ page }) => {
    await page.goto('/messagerie')
    await expect(page.getByRole('heading', { name: /Messagerie/i })).toBeVisible()

    const items = page.locator('a[href^="/messagerie/"]')
    if ((await items.count()) === 0) {
      test.skip(true, 'Aucune conversation disponible')
    }

    await items.first().click()
    const chargerPlus = page.getByText(/Charger plus/i)
    // Le bouton peut être absent si moins de 50 messages
    const hasButton = await chargerPlus.isVisible({ timeout: 3000 }).catch(() => false)
    if (!hasButton) {
      test.skip(true, 'Moins de 50 messages — bouton absent')
    }
    await expect(chargerPlus).toBeVisible()
  })
})

// ─── Petite annonce — bouton Contacter ────────────────────────────────

test.describe('Messagerie — bouton Contacter', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
    })
  })

  test('affiche le bouton Contacter sur une petite annonce', async ({ page }) => {
    await page.goto('/communaute/annonces')
    await expect(page.getByRole('heading', { name: /Annonces/i })).toBeVisible()

    const firstLink = page.locator('article a').first()
    const href = await firstLink.getAttribute('href').catch(() => null)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    await page.goto(href)
    const button = page.getByRole('button', { name: /Contacter le paroissien/i })
    await expect(button).toBeVisible()
  })
})

// ─── Real-time entre 2 browser contexts ───────────────────────────────────────

test.describe('Messagerie - real-time (2 contexts)', () => {
  test('message envoye dans context A apparait dans context B sans refresh', async ({
    browser,
  }) => {
    const contextA = await browser.newContext()
    const contextB = await browser.newContext()
    const pageA = await contextA.newPage()
    const pageB = await contextB.newPage()

    try {
      await loginAsRole(pageA, 'utilisateur-verifie').catch(() => {
        test.skip(true, 'Endpoint login dev non disponible')
      })
      await loginAsRole(pageB, 'contributeur').catch(() => {
        test.skip(true, 'Endpoint login dev non disponible')
      })

      await pageA.goto('/messagerie')
      const heading = pageA.getByRole('heading', { name: /Messagerie/i })
      const hasHeading = await heading.isVisible({ timeout: 5_000 }).catch(() => false)
      if (!hasHeading) {
        test.skip(true, 'Page messagerie non accessible')
        return
      }

      const items = pageA.locator('a[href^="/messagerie/"]')
      const count = await items.count()
      if (count === 0) {
        test.skip(true, 'Aucune conversation partagee pour le test real-time')
        return
      }

      const href = await items.first().getAttribute('href')
      if (!href) return

      await pageA.goto(href)
      await pageB.goto(href)

      await expect(pageA.getByRole('textbox')).toBeVisible({ timeout: 5_000 })
      await expect(pageB.getByRole('textbox')).toBeVisible({ timeout: 5_000 })

      const msg = `RT-E2E-${String(Date.now())}`
      await pageA.getByRole('textbox').fill(msg)
      await pageA.getByRole('button', { name: /Envoyer/i }).click()

      await expect(pageB.getByText(msg)).toBeVisible({ timeout: 10_000 })
    } finally {
      await contextA.close()
      await contextB.close()
    }
  })
})
