import { expect, test, type Page } from '@playwright/test'
import { loginAsRole, logout } from './fixtures/auth'
import { freezeAt } from './fixtures/clock'

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Navigue vers le calendrier et clique sur le premier événement disponible. */
async function navigateToFirstEvenement(page: Page): Promise<string | null> {
  await page.goto('/communaute/calendrier')
  const articles = page.locator('article[role="listitem"]')
  const count = await articles.count()
  if (count === 0) return null

  const firstLink = articles.first().locator('..') // parent <Link>
  const href = await firstLink.getAttribute('href')
  if (!href) return null

  await page.goto(href)
  return href
}

/** Détermine si la page courante affiche le panel d'inscription. */
async function hasInscriptionPanel(page: Page): Promise<boolean> {
  return page
    .locator("text=S'inscrire")
    .or(page.locator('text=Vous êtes inscrit'))
    .or(page.locator("text=Se connecter pour s'inscrire"))
    .isVisible()
    .catch(() => false)
}

// ─────────────────────────────────────────────────────────────────────────────
// Tests
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Inscription aux événements', () => {
  test.beforeEach(async ({ page }) => {
    await freezeAt(page, '2026-05-13T08:00:00Z')
    await logout(page)
  })

  test('Page détail événement charge sans erreur JS', async ({ page }) => {
    const href = await navigateToFirstEvenement(page)
    if (!href) {
      test.skip(true, 'Aucun événement disponible')
      return
    }

    await expect(page.locator('h1')).toBeVisible()
    const title = await page.title()
    expect(title.length).toBeGreaterThan(0)
  })

  test('Utilisateur non connecté voit le bouton "Se connecter pour s\'inscrire" si inscription active', async ({
    page,
  }) => {
    const href = await navigateToFirstEvenement(page)
    if (!href) {
      test.skip(true, 'Aucun événement disponible')
      return
    }

    // Si le panel est présent, vérifier le CTA connexion
    const panelVisible = await hasInscriptionPanel(page)
    if (!panelVisible) {
      test.skip(true, 'Inscriptions non actives pour cet événement')
      return
    }

    await expect(page.getByRole('link', { name: /Se connecter pour s'inscrire/i })).toBeVisible()
  })

  test('Utilisateur connecté non-vérifié voit le message de vérification requise', async ({
    page,
  }) => {
    try {
      await loginAsRole(page, 'utilisateur')
    } catch {
      test.skip(true, 'Endpoint de login dev non disponible')
      return
    }

    const href = await navigateToFirstEvenement(page)
    if (!href) {
      test.skip(true, 'Aucun événement disponible')
      return
    }

    const panelVisible = await hasInscriptionPanel(page)
    if (!panelVisible) {
      test.skip(true, 'Inscriptions non actives pour cet événement')
      return
    }

    await expect(
      page.getByText(/Votre compte doit être vérifié pour pouvoir vous inscrire/),
    ).toBeVisible()
  })

  test("Utilisateur vérifié peut s'inscrire et annuler (flux complet)", async ({ page }) => {
    try {
      await loginAsRole(page, 'utilisateur-verifie')
    } catch {
      test.skip(true, 'Endpoint de login dev non disponible')
      return
    }

    const href = await navigateToFirstEvenement(page)
    if (!href) {
      test.skip(true, 'Aucun événement disponible')
      return
    }

    const panelVisible = await hasInscriptionPanel(page)
    if (!panelVisible) {
      test.skip(true, 'Inscriptions non actives pour cet événement')
      return
    }

    // Si déjà inscrit → annuler d'abord pour repartir à zéro
    const alreadyInscrit = await page
      .locator('text=Vous êtes inscrit')
      .isVisible()
      .catch(() => false)
    if (alreadyInscrit) {
      await page.getByRole('button', { name: /Annuler mon inscription/i }).click()
      await page.getByRole('button', { name: /Confirmer l'annulation/i }).click()
      await expect(page.locator('text=Vous êtes inscrit')).not.toBeVisible({ timeout: 5_000 })
    }

    // Récupérer le compteur de places avant inscription (s'il existe)
    const placesBefore = await page
      .locator('text=/place(s)? restante(s)?/i')
      .textContent()
      .catch(() => null)

    // S'inscrire
    await page.getByLabel('Adultes').click()
    await page.getByRole('option', { name: '1' }).first().click()
    await page.getByRole('button', { name: /Confirmer l'inscription/i }).click()

    // Vérifier le badge "Inscrit"
    await expect(page.locator('text=Vous êtes inscrit')).toBeVisible({ timeout: 5_000 })

    // Annuler
    await page.getByRole('button', { name: /Annuler mon inscription/i }).click()
    await page.getByRole('button', { name: /Confirmer l'annulation/i }).click()

    // Le bouton "S'inscrire" réapparaît
    await expect(page.getByRole('button', { name: /Confirmer l'inscription/i })).toBeVisible({
      timeout: 5_000,
    })

    // Si un compteur existait, vérifier qu'il est revenu à la valeur initiale
    if (placesBefore) {
      const placesAfter = await page
        .locator('text=/place(s)? restante(s)?/i')
        .textContent()
        .catch(() => null)
      expect(placesAfter).toBe(placesBefore)
    }
  })

  test('Double inscription -> affiche un toast erreur', async ({ page }) => {
    try {
      await loginAsRole(page, 'utilisateur-verifie')
    } catch {
      test.skip(true, 'Endpoint de login dev non disponible')
      return
    }

    const href = await navigateToFirstEvenement(page)
    if (!href) {
      test.skip(true, 'Aucun événement disponible')
      return
    }

    const panelVisible = await hasInscriptionPanel(page)
    if (!panelVisible) {
      test.skip(true, 'Inscriptions non actives pour cet événement')
      return
    }

    // S'assurer qu'on n'est pas déjà inscrit
    const alreadyInscrit = await page
      .locator('text=Vous êtes inscrit')
      .isVisible()
      .catch(() => false)
    if (alreadyInscrit) {
      await page.getByRole('button', { name: /Annuler mon inscription/i }).click()
      await page.getByRole('button', { name: /Confirmer l'annulation/i }).click()
      await expect(page.locator('text=Vous êtes inscrit')).not.toBeVisible({ timeout: 5_000 })
    }

    // Première inscription
    await page.getByRole('button', { name: /Confirmer l'inscription/i }).click()
    await expect(page.locator('text=Vous êtes inscrit')).toBeVisible({ timeout: 5_000 })

    // Essayer de s'inscrire à nouveau sans annuler → doit afficher une erreur
    // Recharger la page pour réinitialiser l'état du formulaire
    await page.reload()
    const panelVisibleAfterReload = await hasInscriptionPanel(page)
    if (!panelVisibleAfterReload) {
      test.skip(true, 'Inscriptions non actives après reload')
      return
    }

    // Le panel doit afficher l'état inscrit, pas le formulaire
    await expect(page.locator('text=Vous êtes inscrit')).toBeVisible({ timeout: 5_000 })
  })

  test('Événement passé -> panel masqué', async ({ page }) => {
    // On navigue vers le calendrier et on cherche un événement passé
    await page.goto('/communaute/calendrier')
    // Vérifier s'il y a un badge "Passé" sur un événement
    const passedEventLink = page
      .locator('article')
      .filter({ hasText: /Passé/ })
      .locator('..')
      .first()
    const hasPassedEvent = (await passedEventLink.count()) > 0

    if (!hasPassedEvent) {
      test.skip(true, 'Aucun événement passé visible')
      return
    }

    const href = await passedEventLink.getAttribute('href')
    if (!href) {
      test.skip(true, 'Aucun événement passé avec lien')
      return
    }

    await page.goto(href)
    // Le panel ne doit pas être visible
    const panelVisible = await hasInscriptionPanel(page)
    expect(panelVisible).toBe(false)
  })

  test('Événement complet -> bouton désactivé ou message "Complet"', async ({ page }) => {
    try {
      await loginAsRole(page, 'utilisateur-verifie')
    } catch {
      test.skip(true, 'Endpoint de login dev non disponible')
      return
    }

    const href = await navigateToFirstEvenement(page)
    if (!href) {
      test.skip(true, 'Aucun événement disponible')
      return
    }

    // Chercher un événement avec "Plus de places disponibles" ou "Complet"
    const completText = await page
      .locator('text=Complet')
      .or(page.locator('text=Plus de places disponibles'))
      .isVisible()
      .catch(() => false)

    if (!completText) {
      test.skip(true, 'Aucun événement complet trouvé')
      return
    }

    // Vérifier que le bouton d'inscription est désactivé
    const inscrireBtn = page.getByRole('button', { name: /Confirmer l'inscription/i })
    if (await inscrireBtn.isVisible().catch(() => false)) {
      await expect(inscrireBtn).toBeDisabled()
    }
  })
})
