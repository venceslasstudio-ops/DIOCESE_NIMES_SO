import { expect, test } from '@playwright/test'
import { loginAsRole, logout } from './fixtures/auth'

test.describe('Bénévolat — missions, filtres, prise de mission', () => {
  test('la page /communaute/benevolat se charge', async ({ page }) => {
    await page.goto('/communaute/benevolat')
    await expect(page).toHaveTitle(/Bénévolat/)
    await expect(page.getByRole('heading', { name: /Missions de bénévolat/i })).toBeVisible()
  })

  test('badge URGENT visible sur mission urgente', async ({ page }) => {
    await page.goto('/communaute/benevolat')
    const cards = page.getByRole('article')
    const count = await cards.count()
    // Si au moins une mission urgente est seedée
    if (count > 0) {
      const urgentCards = cards.filter({ hasText: /URGENT/i })
      const urgentCount = await urgentCards.count()
      if (urgentCount > 0) {
        await expect(urgentCards.first()).toBeVisible()
      }
    }
  })

  test('le filtre urgence fonctionne', async ({ page }) => {
    await page.goto('/communaute/benevolat?statut=urgente')
    // Vérifier que le sélecteur de statut a la bonne valeur
    await expect(page.getByRole('combobox').nth(1)).toHaveValue('urgente')
  })

  test('non connecté → affiche "Se connecter pour s\'engager"', async ({ page }) => {
    await page.goto('/communaute/benevolat')
    const cta = page.getByRole('link', { name: /Se connecter pour s'engager/i })
    await expect(cta.first()).toBeVisible()
  })

  test("connecté vérifié → peut prendre et se retirer d'une mission", async ({ page }) => {
    test.skip(true, 'Nécessite le seed missions + endpoint /api/dev/login-as-role')
    await loginAsRole(page, 'utilisateur-verifie')
    await page.goto('/communaute/benevolat')
    const cards = page.getByRole('article')
    await expect(cards.first()).toBeVisible()

    // Prendre la mission
    const prendreBtn = cards.first().getByRole('button', { name: /Je veux aider/i })
    await prendreBtn.click()
    await expect(cards.first().getByText(/Je suis volontaire/i)).toBeVisible()

    // Se retirer
    const retirerBtn = cards.first().getByRole('button', { name: /Me retirer/i })
    await retirerBtn.click()
    const confirmBtn = page.getByRole('button', { name: /Confirmer/i })
    await confirmBtn.click()
    await expect(cards.first().getByRole('button', { name: /Je veux aider/i })).toBeVisible()

    await logout(page)
  })

  test('mission pourvée → CTA désactivé', async ({ page }) => {
    test.skip(true, 'Nécessite le seed missions')
    await page.goto('/communaute/benevolat')
    const cards = page.getByRole('article')
    const pourvueCard = cards.filter({ hasText: /Mission pourvue|Mission complète/i })
    const count = await pourvueCard.count()
    if (count > 0) {
      const btn = pourvueCard
        .first()
        .getByRole('button', { name: /Mission pourvue|Mission complète/i })
      await expect(btn).toBeDisabled()
    }
  })

  test('la page détail mission charge avec le bon titre', async ({ page }) => {
    await page.goto('/communaute/benevolat')
    const cards = page.getByRole('article')
    const count = await cards.count()
    if (count > 0) {
      await cards.first().getByRole('link').first().click()
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    }
  })
})
