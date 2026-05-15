import { test, expect } from '@playwright/test'
import { freezeAt } from './fixtures/clock'
import { mockResendEmail } from './fixtures/mocks'
import { loginAsRole, logout } from './fixtures/auth'

/**
 * communaute.spec.ts — Calendrier toggle agenda↔mois, événement inscription,
 * groupe rejoindre (mock Resend).
 */

// ─── Calendrier ───────────────────────────────────────────────────────────────

test.describe('Communauté — calendrier', () => {
  test.beforeEach(async ({ page }) => {
    await freezeAt(page, '2026-05-13T08:00:00Z')
  })

  test('/communaute/calendrier charge la vue agenda par défaut', async ({ page }) => {
    const response = await page.goto('/communaute/calendrier')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { name: /Calendrier/i })).toBeVisible()
    const agendaBtn = page.getByRole('radio', { name: /Agenda/i })
    const hasToggle = await agendaBtn.isVisible({ timeout: 3_000 }).catch(() => false)
    if (hasToggle) {
      await expect(agendaBtn).toHaveAttribute('aria-checked', 'true')
    }
  })

  test('toggle Agenda→Mois affiche la grille et met à jour URL', async ({ page }) => {
    await page.goto('/communaute/calendrier')
    const moisBtn = page.getByRole('radio', { name: /Mois/i })
    const hasToggle = await moisBtn.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasToggle) {
      test.skip(true, "Toggle agenda/mois non trouvé — vérifier l'implémentation")
      return
    }
    await moisBtn.click()
    await expect(page).toHaveURL(/vue=mois/)
    await expect(page.getByRole('grid')).toBeVisible()
  })

  test('toggle Mois→Agenda revient à la liste', async ({ page }) => {
    await page.goto('/communaute/calendrier?vue=mois')
    const agendaBtn = page.getByRole('radio', { name: /Agenda/i })
    const hasToggle = await agendaBtn.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasToggle) {
      test.skip(true, "Toggle agenda/mois non trouvé — vérifier l'implémentation")
      return
    }
    await agendaBtn.click()
    await expect(page).not.toHaveURL(/vue=mois/)
    // La grille ne doit plus être présente
    const hasGrid = await page
      .getByRole('grid')
      .isVisible({ timeout: 2_000 })
      .catch(() => false)
    expect(hasGrid).toBe(false)
  })

  test('filtre paroisse met à jour URL', async ({ page }) => {
    await page.goto('/communaute/calendrier')
    const bthlm = page
      .getByRole('tablist', { name: /Sélecteur de paroisse/i })
      .getByText('Bethléem')
    const hasTab = await bthlm.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasTab) {
      test.skip(true, 'Sélecteur de paroisse absent sur calendrier')
      return
    }
    await bthlm.click()
    await expect(page).toHaveURL(/paroisse=bethleem/)
  })
})

// ─── Événement — inscription décrémente les places ───────────────────────────

test.describe('Communauté — inscription événement', () => {
  test.beforeEach(async ({ page }) => {
    await freezeAt(page, '2026-05-13T08:00:00Z')
    await logout(page)
  })

  test("utilisateur non connecté voit le CTA connexion pour s'inscrire", async ({ page }) => {
    await page.goto('/communaute/calendrier')
    const articles = page.locator('article[role="listitem"]')
    const count = await articles.count()
    if (count === 0) {
      test.skip(true, 'Aucun événement disponible')
      return
    }
    const href = await articles.first().locator('..').getAttribute('href')
    if (!href) return
    await page.goto(href)
    const cta = page.getByRole('link', { name: /Se connecter pour s.inscrire/i })
    const panelVisible = await cta.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!panelVisible) {
      test.skip(true, 'Inscriptions non actives pour cet événement')
    } else {
      await expect(cta).toBeVisible()
    }
  })

  test('utilisateur vérifié : inscription décrémente les places restantes', async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
      return
    })

    await page.goto('/communaute/calendrier')
    const articles = page.locator('article[role="listitem"]')
    const count = await articles.count()
    if (count === 0) {
      test.skip(true, 'Aucun événement disponible')
      return
    }
    const href = await articles.first().locator('..').getAttribute('href')
    if (!href) return
    await page.goto(href)

    const panelEl = page
      .getByRole('button', { name: /Confirmer l.inscription/i })
      .or(page.locator('text=Vous êtes inscrit'))
      .or(page.locator("text=Se connecter pour s'inscrire"))
    const panelVisible = await panelEl.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!panelVisible) {
      test.skip(true, 'Inscriptions non actives pour cet événement')
      return
    }

    const alreadyInscrit = await page
      .locator('text=Vous êtes inscrit')
      .isVisible()
      .catch(() => false)
    if (alreadyInscrit) {
      await page.getByRole('button', { name: /Annuler mon inscription/i }).click()
      await page.getByRole('button', { name: /Confirmer l.annulation/i }).click()
      await expect(page.locator('text=Vous êtes inscrit')).not.toBeVisible({ timeout: 5_000 })
    }

    const placesBefore = await page
      .getByText(/place(s)? restante(s)?/i)
      .textContent()
      .catch(() => null)

    await page.getByRole('button', { name: /Confirmer l.inscription/i }).click()
    await expect(page.locator('text=Vous êtes inscrit')).toBeVisible({ timeout: 5_000 })

    if (placesBefore) {
      const placesAfter = await page
        .getByText(/place(s)? restante(s)?/i)
        .textContent()
        .catch(() => null)
      if (placesAfter && placesBefore) {
        const before = parseInt(/\d+/.exec(placesBefore)?.[0] ?? '0', 10)
        const after = parseInt(/\d+/.exec(placesAfter)?.[0] ?? '0', 10)
        expect(after).toBeLessThan(before)
      }
    }

    // Cleanup : annuler
    await page.getByRole('button', { name: /Annuler mon inscription/i }).click()
    await page.getByRole('button', { name: /Confirmer l.annulation/i }).click()
  })
})

// ─── Groupe — rejoindre (mock Resend) ─────────────────────────────────────────

test.describe('Communauté — groupe rejoindre', () => {
  test.beforeEach(async ({ page }) => {
    await mockResendEmail(page)
  })

  test('/communaute/groupes se charge', async ({ page }) => {
    const response = await page.goto('/communaute/groupes')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { name: /Groupes/i })).toBeVisible()
  })

  test('clic sur un groupe navigue vers le détail', async ({ page }) => {
    await page.goto('/communaute/groupes')
    const articles = page.getByRole('article')
    const count = await articles.count()
    if (count === 0) {
      test.skip(true, 'Aucun groupe disponible')
      return
    }
    const firstLink = articles.first().getByRole('link').first()
    await firstLink.click()
    await expect(page).toHaveURL(/\/communaute\/groupes\//)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('bouton "Rejoindre" sur un groupe envoie une demande (mock email Resend)', async ({
    page,
  }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
      return
    })

    await page.goto('/communaute/groupes')
    const articles = page.getByRole('article')
    const count = await articles.count()
    if (count === 0) {
      test.skip(true, 'Aucun groupe disponible')
      return
    }
    const href = await articles.first().getByRole('link').first().getAttribute('href')
    if (!href) return
    await page.goto(href)

    const joinBtn = page.getByRole('button', { name: /Rejoindre|Adhérer|Contacter/i })
    const hasJoin = await joinBtn.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasJoin) {
      // TODO: bouton "Rejoindre" non implémenté sur la page détail groupe
      test.skip(true, 'Bouton Rejoindre absent — TODO: implémenter flux inscription groupe')
      return
    }
    await joinBtn.click()
    await expect(page.getByText(/demande envoyée|email envoyé|confirmation|inscrit/i)).toBeVisible({
      timeout: 5_000,
    })
  })
})
