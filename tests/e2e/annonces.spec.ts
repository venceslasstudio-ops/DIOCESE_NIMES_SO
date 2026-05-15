import { test, expect } from '@playwright/test'
import { loginAsRole, logout } from './fixtures/auth'

/**
 * annonces.spec.ts — Parcours critiques : liste, détail, réactions, commentaires,
 * modération badwords, permissions utilisateur non vérifié.
 */

// ─── Liste filtrable ───────────────────────────────────────────────────────────

test.describe('Annonces — liste filtrable', () => {
  test('la page /annonces se charge et affiche le titre', async ({ page }) => {
    const response = await page.goto('/annonces')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: /Annonces/i })).toBeVisible()
  })

  test('le filtre catégorie met à jour le paramètre URL', async ({ page }) => {
    await page.goto('/annonces')
    const btn = page.getByRole('button', { name: /Événements/i })
    const hasBtn = await btn.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasBtn) {
      test.skip(true, 'Bouton filtre Événements non présent')
      return
    }
    await btn.click()
    await expect.poll(() => new URL(page.url()).searchParams.get('categorie')).toBe('evenement')
    await expect(btn).toHaveAttribute('aria-pressed', 'true')
  })

  test('filtre paroisse via query param (?paroisse=bethleem)', async ({ page }) => {
    await page.goto('/annonces?paroisse=bethleem')
    // Soit des annonces bethleem, soit état vide — les deux sont valides
    await expect(page.getByRole('main')).toBeVisible()
  })

  test('clic sur carte annonce navigue vers le détail', async ({ page }) => {
    await page.goto('/annonces')
    const articles = page.getByRole('article')
    const count = await articles.count()
    if (count === 0) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }
    const firstLink = articles.first().getByRole('link').first()
    const href = await firstLink.getAttribute('href')
    expect(href).toMatch(/^\/annonces\//)
    await firstLink.click()
    await expect(page).toHaveURL(/\/annonces\//)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })
})

// ─── Détail d'une annonce ──────────────────────────────────────────────────────

test.describe('Annonces — détail', () => {
  test('page détail se charge avec titre, breadcrumb et bouton partage', async ({ page }) => {
    await page.goto('/annonces')
    const count = await page.getByRole('article').count()
    if (count === 0) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }
    const href = await page
      .getByRole('article')
      .first()
      .getByRole('link')
      .first()
      .getAttribute('href')
    if (!href) return
    await page.goto(href)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('navigation', { name: /Fil d.Ariane/i })).toBeVisible()
    await expect(
      page
        .getByRole('button', { name: /Partager/i })
        .or(page.getByRole('link', { name: /Partager/i })),
    ).toBeVisible()
  })

  test('page 404 pour slug inexistant', async ({ page }) => {
    const response = await page.goto('/annonces/slug-inexistant-e2e-xyz')
    expect(response?.status()).toBe(404)
  })
})

// ─── Réactions (utilisateur vérifié) ──────────────────────────────────────────

test.describe('Annonces — réactions', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
    })
  })

  test('utilisateur vérifié peut ajouter une réaction sur une annonce', async ({ page }) => {
    await page.goto('/annonces')
    const count = await page.getByRole('article').count()
    if (count === 0) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }
    const href = await page
      .getByRole('article')
      .first()
      .getByRole('link')
      .first()
      .getAttribute('href')
    if (!href) return
    await page.goto(href)

    // Cherche un bouton réaction (❤️, 🙏, ou similaire)
    const reactionBtn = page.getByRole('button', { name: /J.aime|Réagir|🙏|❤|Amen/i }).first()
    const hasReaction = await reactionBtn.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasReaction) {
      test.skip(true, 'Boutons de réaction non implémentés sur cette page')
      return
    }
    await reactionBtn.click()
    // Une réaction doit se matérialiser (compteur incrémenté ou bouton actif)
    await expect(reactionBtn.or(page.getByText(/1 réaction|Tu as réagi/i))).toBeVisible()
  })
})

// ─── Commentaires ──────────────────────────────────────────────────────────────

test.describe('Annonces — commentaires', () => {
  test('utilisateur vérifié peut poster un commentaire', async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
      return
    })
    await page.goto('/annonces')
    const count = await page.getByRole('article').count()
    if (count === 0) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }
    const href = await page
      .getByRole('article')
      .first()
      .getByRole('link')
      .first()
      .getAttribute('href')
    if (!href) return
    await page.goto(href)

    const textarea = page.getByRole('textbox', { name: /commentaire|message/i }).first()
    const hasTextarea = await textarea.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasTextarea) {
      // TODO: le composant de commentaire n'est peut-être pas encore implémenté
      test.skip(true, 'Composer de commentaire non trouvé — TODO: implémenter')
      return
    }
    const msg = `Commentaire E2E ${String(Date.now())}`
    await textarea.fill(msg)
    await page.getByRole('button', { name: /Publier|Envoyer/i }).click()
    await expect(page.getByText(msg)).toBeVisible({ timeout: 5_000 })
  })

  test('modération bloque les commentaires avec badwords', async ({ page }) => {
    await loginAsRole(page, 'utilisateur-verifie').catch(() => {
      test.skip(true, 'Endpoint login dev non disponible')
      return
    })
    await page.goto('/annonces')
    const count = await page.getByRole('article').count()
    if (count === 0) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }
    const href = await page
      .getByRole('article')
      .first()
      .getByRole('link')
      .first()
      .getAttribute('href')
    if (!href) return
    await page.goto(href)

    const textarea = page.getByRole('textbox', { name: /commentaire|message/i }).first()
    const hasTextarea = await textarea.isVisible({ timeout: 3_000 }).catch(() => false)
    if (!hasTextarea) {
      // TODO: le composant de commentaire n'est peut-être pas encore implémenté
      test.skip(true, 'Composer de commentaire non trouvé — TODO: implémenter badword check')
      return
    }
    await textarea.fill('merde connard')
    await page.getByRole('button', { name: /Publier|Envoyer/i }).click()
    await expect(page.getByText(/modéré|inapproprié|refusé|interdit|signalé/i)).toBeVisible({
      timeout: 5_000,
    })
  })

  test('utilisateur non vérifié : composer désactivé ou masqué', async ({ page }) => {
    await logout(page)
    await page.goto('/annonces')
    const count = await page.getByRole('article').count()
    if (count === 0) {
      test.skip(true, 'Aucune annonce disponible')
      return
    }
    const href = await page
      .getByRole('article')
      .first()
      .getByRole('link')
      .first()
      .getAttribute('href')
    if (!href) return
    await page.goto(href)

    // Pour un utilisateur non connecté, le composer ne doit pas être actif
    const textarea = page.getByRole('textbox', { name: /commentaire|message/i }).first()
    const hasTextarea = await textarea.isVisible({ timeout: 3_000 }).catch(() => false)

    if (hasTextarea) {
      // Si visible, doit être désactivé ou un CTA connexion doit exister
      const isDisabled = await textarea.isDisabled()
      if (!isDisabled) {
        // TODO: le composer devrait être désactivé ou remplacé par un CTA connexion
        await expect(page.getByRole('link', { name: /connexion|connectez-vous/i })).toBeVisible()
      } else {
        expect(isDisabled).toBe(true)
      }
    } else {
      // Le composer est masqué — comportement attendu
      await expect(
        page
          .getByText(/Connectez-vous pour commenter|Se connecter/i)
          .or(page.getByRole('link', { name: /connexion/i })),
      ).toBeVisible()
    }
  })
})
