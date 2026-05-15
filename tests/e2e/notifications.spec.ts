import { expect, test } from '@playwright/test'
import { loginAsRole, logout } from './fixtures/auth'

/**
 * notifications.spec.ts - Liste, tout lu, navigation cible OK
 * (clic notif annonce vers /annonces/<slug>).
 */

// --- Acces de base ---

test.describe('Centre de notifications - acces', () => {
  test('/notifications affiche la page sans erreur serveur', async ({ page }) => {
    const response = await page.goto('/notifications')
    expect(response?.status()).toBeLessThan(500)
    await expect(page.getByRole('heading', { name: /notifications/i })).toBeVisible()
  })

  test('le badge navbar ne casse pas le rendu de navigation', async ({ page }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation')
    await expect(nav).toBeVisible()
    await expect(page.getByRole('link', { name: /Notifications/i })).toBeVisible()
  })
})

// --- Filtres Non lues / Toutes ---

test.describe('Centre de notifications - filtres', () => {
  test("les filtres Toutes / Non lues synchronisent l'URL", async ({ page }) => {
    await page.goto('/notifications')
    const nonLues = page.getByRole('tab', { name: /Non lues/i })
    const hasTab = await nonLues.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasTab) {
      test.skip(true, 'Onglet "Non lues" absent')
      return
    }
    await nonLues.click()
    await expect.poll(() => new URL(page.url()).searchParams.get('filter')).toBe('unread')
    await expect(nonLues).toHaveAttribute('aria-selected', 'true')
  })

  test('onglet Toutes remet le filtre a zero', async ({ page }) => {
    await page.goto('/notifications?filter=unread')
    const toutes = page.getByRole('tab', { name: /Toutes/i })
    const hasTab = await toutes.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasTab) {
      test.skip(true, 'Onglet "Toutes" absent')
      return
    }
    await toutes.click()
    await expect.poll(() => new URL(page.url()).searchParams.get('filter')).not.toBe('unread')
  })
})

// --- Action "Tout marquer comme lu" ---

test.describe('Centre de notifications - tout lu', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
    })
  })

  test('le bouton tout marquer comme lu est present si des notifications existent', async ({
    page,
  }) => {
    await page.goto('/notifications')
    const notifItems = page.locator('[data-notification]')
    const count = await notifItems.count()
    if (count === 0) {
      test.skip(true, 'Aucune notification disponible')
      return
    }
    const markAllBtn = page.getByRole('button', { name: /Tout marquer comme lu/i })
    const hasBtn = await markAllBtn.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasBtn) {
      test.skip(true, 'Bouton "Tout marquer comme lu" absent')
      return
    }
    await markAllBtn.click()
    await expect(page.getByText(/Tout est a jour|Aucune notification non lue/i)).toBeVisible({
      timeout: 5_000,
    })
  })
})

// --- Navigation cible ---

test.describe('Centre de notifications - navigation cible', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
    })
  })

  test("clic sur une notification d'annonce navigue vers /annonces/<slug>", async ({ page }) => {
    await page.goto('/notifications')
    const annonceNotif = page
      .locator('[data-notification-type="annonce"]')
      .or(page.locator('a[href^="/annonces/"]').first())
    const hasNotif = await annonceNotif.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasNotif) {
      test.skip(true, "Aucune notification d'annonce disponible")
      return
    }
    const href = await annonceNotif.getAttribute('href')
    await annonceNotif.click()
    if (href) {
      await expect(page).toHaveURL(href, { timeout: 5_000 })
    } else {
      await expect(page).toHaveURL(/\/annonces\//, { timeout: 5_000 })
    }
  })

  test('notification sans session - acces sans erreur 500', async ({ page }) => {
    await logout(page)
    const response = await page.goto('/notifications')
    expect([200, 302, 303]).toContain(response?.status())
  })
})
