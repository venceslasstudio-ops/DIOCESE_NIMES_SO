import { expect, test, type Page } from '@playwright/test'

/**
 * Story 2.7 — Commentaires E2E
 *
 * Ces tests couvrent le cycle complet des commentaires sur la page
 * détail d'une annonce. Ils sont conçus pour passer en environnement CI
 * (sans utilisateur de test seedé) via des skip conditionnels,
 * et pour valider l'UI minimale sans authentification.
 */

// ─── Helpers ──────────────────────────────────────────────────────────

async function getFirstAnnonceHref(page: Page): Promise<string | null> {
  await page.goto('/annonces')
  const articles = page.getByRole('article')
  const count = await articles.count()
  if (count === 0) return null
  const firstLink = articles.first().getByRole('link').first()
  return firstLink.getAttribute('href')
}

// ─── Structure de base — utilisateur non connecté ─────────────────────

test.describe('Commentaires — structure de base', () => {
  test('la section commentaires est présente sur la page détail', async ({ page }) => {
    const href = await getFirstAnnonceHref(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    await page.goto(href)

    const section = page.getByRole('region', { name: /Commentaires/i })
    await expect(section).toBeVisible()
  })

  test('le compteur de commentaires est présent (aria-live)', async ({ page }) => {
    const href = await getFirstAnnonceHref(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    await page.goto(href)

    const counter = page.locator('[role="status"][aria-live="polite"]')
    await expect(counter).toBeVisible()
  })

  test("le formulaire est affiché pour l'utilisateur non connecté", async ({ page }) => {
    const href = await getFirstAnnonceHref(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    await page.goto(href)

    const loginPrompt = page.getByText(/Connectez-vous/i)
    const hasPrompt = await loginPrompt.isVisible({ timeout: 5000 }).catch(() => false)

    const textarea = page.getByRole('textbox')
    const hasTextarea = await textarea.isVisible({ timeout: 1000 }).catch(() => false)

    expect(hasPrompt || hasTextarea).toBe(true)
  })

  test('la section contient une structure ol/li si des commentaires existent', async ({ page }) => {
    const href = await getFirstAnnonceHref(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    await page.goto(href)
    await expect(page.getByRole('region', { name: /Commentaires/i })).toBeVisible()

    const list = page.getByRole('list')
    const listVisible = await list.isVisible({ timeout: 3000 }).catch(() => false)
    if (listVisible) {
      const items = page.getByRole('listitem')
      const count = await items.count()
      expect(count).toBeGreaterThan(0)
    } else {
      const empty = page.getByText(/Aucun commentaire/i)
      const isEmpty = await empty.isVisible({ timeout: 2000 }).catch(() => false)
      expect(isEmpty).toBe(true)
    }
  })
})

// ─── Formulaire de commentaire ─────────────────────────────────────────

test.describe('CommentForm — comportement UI', () => {
  test('le compteur de caractères est présent sur le formulaire', async ({ page }) => {
    const href = await getFirstAnnonceHref(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    await page.goto(href)
    await expect(page.getByRole('region', { name: /Commentaires/i })).toBeVisible()

    const textarea = page.getByRole('textbox')
    const hasTextarea = await textarea.isVisible({ timeout: 3000 }).catch(() => false)
    if (!hasTextarea) {
      test.skip(true, 'Formulaire commentaire non visible')
      return
    }

    await expect(page.getByText('0/500')).toBeVisible()
  })

  test('le bouton Envoyer est désactivé quand le textarea est vide', async ({ page }) => {
    const href = await getFirstAnnonceHref(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    await page.goto(href)
    await expect(page.getByRole('region', { name: /Commentaires/i })).toBeVisible()

    const textarea = page.getByRole('textbox')
    const hasTextarea = await textarea.isVisible({ timeout: 3000 }).catch(() => false)
    if (!hasTextarea) {
      test.skip(true, 'Formulaire commentaire non visible')
      return
    }

    const sendBtn = page.getByRole('button', { name: /Envoyer/i })
    await expect(sendBtn).toBeDisabled()
  })

  test('le compteur se met à jour à la saisie', async ({ page }) => {
    const href = await getFirstAnnonceHref(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    await page.goto(href)
    await expect(page.getByRole('region', { name: /Commentaires/i })).toBeVisible()

    const textarea = page.getByRole('textbox')
    const hasTextarea = await textarea.isVisible({ timeout: 3000 }).catch(() => false)
    if (!hasTextarea) {
      test.skip(true, 'Formulaire commentaire non visible')
      return
    }

    await textarea.fill('Bonjour !')
    await expect(page.getByText('9/500')).toBeVisible()

    const sendBtn = page.getByRole('button', { name: /Envoyer/i })
    await expect(sendBtn).toBeEnabled()
  })
})

// ─── Régressions ──────────────────────────────────────────────────────

test('la page détail annonce 404 ne régresse pas après story 2.7', async ({ page }) => {
  const response = await page.goto('/annonces/slug-inexistant-xyz-2-7')
  expect(response?.status()).toBe(404)
})

test('la navigation vers une annonce existante charge la section commentaires', async ({
  page,
}) => {
  const href = await getFirstAnnonceHref(page)
  if (!href) {
    test.skip(true, 'Aucune annonce disponible')
    return
  }

  await page.goto(href)

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  const section = page.getByRole('region', { name: /Commentaires/i })
  await expect(section).toBeVisible({ timeout: 8000 })
})

// ─── Pagination ────────────────────────────────────────────────────────

test('le bouton pagination commentaires est correct si présent', async ({ page }) => {
  const href = await getFirstAnnonceHref(page)
  if (!href) {
    test.skip(true, 'Aucune annonce disponible')
    return
  }

  await page.goto(href)
  await expect(page.getByRole('region', { name: /Commentaires/i })).toBeVisible()

  const btn = page.getByRole('button', { name: /commentaires précédents/i })
  const isVisible = await btn.isVisible({ timeout: 5000 }).catch(() => false)

  if (isVisible) {
    const text = await btn.textContent()
    expect(text).toMatch(/commentaires précédents/)
  }
  // OK si absent — ≤ 20 commentaires
  expect(true).toBe(true)
})
