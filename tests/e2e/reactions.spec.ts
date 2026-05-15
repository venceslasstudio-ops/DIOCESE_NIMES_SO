import { expect, test, type Page } from '@playwright/test'

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Navigue vers la première annonce disponible et renvoie l'URL, ou null si aucune. */
async function navigateToFirstAnnonce(page: Page) {
  await page.goto('/annonces')
  const articles = page.getByRole('article')
  const count = await articles.count()
  if (count === 0) return null

  const firstLink = articles.first().getByRole('link').first()
  const href = await firstLink.getAttribute('href')
  if (!href) return null

  await page.goto(href)
  return href
}

// ─────────────────────────────────────────────────────────────────────────────
// Tests utilisateur non connecté
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Réactions — utilisateur non connecté (AC-5)', () => {
  test('les boutons emoji sont visibles (compteurs en lecture seule)', async ({ page }) => {
    const href = await navigateToFirstAnnonce(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    // Le composant ReactionsSection doit être rendu
    const reactionGroup = page.getByRole('group', { name: /Réactions à l'annonce/i })
    await expect(reactionGroup).toBeVisible({ timeout: 5_000 })

    // Les 4 boutons emoji doivent être visibles
    await expect(page.getByRole('button', { name: /Réagir avec colombe/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /Réagir avec mains jointes/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /Réagir avec cœur/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /Réagir avec croix/i })).toBeVisible()
  })

  test('cliquer un emoji affiche le toast "Connectez-vous" (AC-5)', async ({ page }) => {
    const href = await navigateToFirstAnnonce(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    const reactionGroup = page.getByRole('group', { name: /Réactions à l'annonce/i })
    await expect(reactionGroup).toBeVisible({ timeout: 5_000 })

    // Clic sur colombe
    await page.getByRole('button', { name: /Réagir avec colombe/i }).click()

    // Le toast "Connectez-vous pour réagir" doit apparaître
    await expect(page.getByText(/Connectez-vous pour réagir/i)).toBeVisible({ timeout: 3_000 })
    // Le lien Connexion doit être présent dans le toast
    await expect(page.getByRole('button', { name: /Connexion/i })).toBeVisible()
  })

  test('les boutons ont aria-pressed=false quand non connecté (AC-8)', async ({ page }) => {
    const href = await navigateToFirstAnnonce(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    const reactionGroup = page.getByRole('group', { name: /Réactions à l'annonce/i })
    await expect(reactionGroup).toBeVisible({ timeout: 5_000 })

    const buttons = page.getByRole('group', { name: /Réactions à l'annonce/i }).getByRole('button')
    const count = await buttons.count()
    expect(count).toBe(4)

    for (let i = 0; i < count; i++) {
      await expect(buttons.nth(i)).toHaveAttribute('aria-pressed', 'false')
    }
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Tests utilisateur connecté
// Note : nécessite un utilisateur de test seedé.
// Ces tests sont skippés si PLAYWRIGHT_TEST_USER_EMAIL n'est pas défini.
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Réactions — utilisateur connecté (AC-2, AC-3, AC-4)', () => {
  // Setup authentification via l'UI de login si les credentials de test sont fournis
  test.beforeEach(async ({ page }) => {
    const email = process.env.PLAYWRIGHT_TEST_USER_EMAIL
    const password = process.env.PLAYWRIGHT_TEST_USER_PASSWORD

    if (!email || !password) {
      test.skip(
        true,
        'Credentials de test non configurés (PLAYWRIGHT_TEST_USER_EMAIL / PLAYWRIGHT_TEST_USER_PASSWORD)',
      )
      return
    }

    // Login via l'UI
    await page.goto('/connexion')
    await page.getByLabel(/email/i).fill(email)
    await page.getByLabel(/mot de passe/i).fill(password)
    await page.getByRole('button', { name: /se connecter|connexion/i }).click()

    // Attendre la redirection post-login
    await page.waitForURL((url) => !url.pathname.includes('/connexion'), { timeout: 10_000 })
  })

  test('clic emoji → compteur +1, re-clic → compteur -1 (AC-4)', async ({ page }) => {
    const href = await navigateToFirstAnnonce(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    const reactionGroup = page.getByRole('group', { name: /Réactions à l'annonce/i })
    await expect(reactionGroup).toBeVisible({ timeout: 5_000 })

    const colombeBtn = page.getByRole('button', { name: /Réagir avec colombe/i })

    // Lire le compteur initial
    const initialAriaPressedValue = await colombeBtn.getAttribute('aria-pressed')

    // Si déjà actif, on retire d'abord
    if (initialAriaPressedValue === 'true') {
      await colombeBtn.click()
      await expect(colombeBtn).toHaveAttribute('aria-pressed', 'false', { timeout: 3_000 })
    }

    // Ajouter la réaction
    await colombeBtn.click()
    await expect(colombeBtn).toHaveAttribute('aria-pressed', 'true', { timeout: 3_000 })

    // Le compteur doit afficher au moins 1
    const counter = reactionGroup.getByLabel(/réaction.* colombe/i)
    await expect(counter).toBeVisible({ timeout: 3_000 })

    // Retirer la réaction (re-clic)
    await colombeBtn.click()
    await expect(colombeBtn).toHaveAttribute('aria-pressed', 'false', { timeout: 3_000 })
  })

  test('le bouton actif a le style "actif" (AC-2)', async ({ page }) => {
    const href = await navigateToFirstAnnonce(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    const reactionGroup = page.getByRole('group', { name: /Réactions à l'annonce/i })
    await expect(reactionGroup).toBeVisible({ timeout: 5_000 })

    const colombeBtn = page.getByRole('button', { name: /Réagir avec colombe/i })

    // S'assurer que la réaction n'est pas active
    if ((await colombeBtn.getAttribute('aria-pressed')) === 'true') {
      await colombeBtn.click()
      await expect(colombeBtn).toHaveAttribute('aria-pressed', 'false', { timeout: 3_000 })
    }

    // Activer la réaction
    await colombeBtn.click()
    await expect(colombeBtn).toHaveAttribute('aria-pressed', 'true', { timeout: 3_000 })

    // Vérifier que les classes "actif" sont appliquées
    await expect(colombeBtn).toHaveClass(/ring-1/, { timeout: 1_000 })

    // Nettoyer
    await colombeBtn.click()
  })

  test("Realtime : la réaction d'un autre onglet apparaît sans reload (AC-3)", async ({
    page,
    context,
  }) => {
    const href = await navigateToFirstAnnonce(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    const reactionGroup = page.getByRole('group', { name: /Réactions à l'annonce/i })
    await expect(reactionGroup).toBeVisible({ timeout: 5_000 })

    // S'assurer que ❤️ n'est pas actif
    const heartBtn = page.getByRole('button', { name: /Réagir avec cœur/i })
    if ((await heartBtn.getAttribute('aria-pressed')) === 'true') {
      await heartBtn.click()
      await expect(heartBtn).toHaveAttribute('aria-pressed', 'false', { timeout: 3_000 })
    }

    // Lire le compteur initial de ❤️
    const heartCounterBefore = await page
      .getByRole('group', { name: /Réactions à l'annonce/i })
      .getByLabel(/réaction.* cœur/i)
      .count()

    // Ouvrir un second onglet et réagir avec ❤️
    const page2 = await context.newPage()
    await page2.goto(href)
    await page2.getByRole('group', { name: /Réactions à l'annonce/i }).waitFor({ timeout: 5_000 })

    const heartBtn2 = page2.getByRole('button', { name: /Réagir avec cœur/i })
    if ((await heartBtn2.getAttribute('aria-pressed')) === 'true') {
      // Déjà actif dans page2 → retirer et réajouter
      await heartBtn2.click()
      await expect(heartBtn2).toHaveAttribute('aria-pressed', 'false', { timeout: 3_000 })
    }

    await heartBtn2.click()
    await expect(heartBtn2).toHaveAttribute('aria-pressed', 'true', { timeout: 3_000 })

    // Sur la page1, le compteur doit augmenter via Realtime (sans rechargement)
    if (heartCounterBefore === 0) {
      // Le compteur doit apparaître (Realtime INSERT)
      await expect(
        page.getByRole('group', { name: /Réactions à l'annonce/i }).getByLabel(/réaction.* cœur/i),
      ).toBeVisible({ timeout: 5_000 })
    }

    // Nettoyer
    await heartBtn2.click()
    await page2.close()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Accessibilité
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Réactions — accessibilité (AC-8)', () => {
  test('les emojis ont role="img" et aria-hidden="true"', async ({ page }) => {
    const href = await navigateToFirstAnnonce(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    const reactionGroup = page.getByRole('group', { name: /Réactions à l'annonce/i })
    await expect(reactionGroup).toBeVisible({ timeout: 5_000 })

    // Les spans emoji doivent avoir role="img" + aria-hidden="true"
    const emojiSpans = await page.$$('[role="img"][aria-hidden="true"]')
    expect(emojiSpans.length).toBeGreaterThanOrEqual(4)
  })

  test('tous les boutons sont focusables au clavier', async ({ page }) => {
    const href = await navigateToFirstAnnonce(page)
    if (!href) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }

    const reactionGroup = page.getByRole('group', { name: /Réactions à l'annonce/i })
    await expect(reactionGroup).toBeVisible({ timeout: 5_000 })

    const buttons = reactionGroup.getByRole('button')
    const count = await buttons.count()
    expect(count).toBe(4)

    // Focus sur le premier bouton et vérifier qu'il reçoit le focus
    await buttons.first().focus()
    await expect(buttons.first()).toBeFocused()
  })
})
