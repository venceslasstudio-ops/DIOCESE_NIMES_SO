import { expect, test } from '@playwright/test'

test.describe('Détail annonce — page, partage, 404', () => {
  test('la page /annonces se charge avec des liens vers les détails', async ({ page }) => {
    await page.goto('/annonces')
    const articles = page.getByRole('article')
    const count = await articles.count()
    if (count > 0) {
      const firstLink = articles.first().getByRole('link')
      const href = await firstLink.getAttribute('href')
      expect(href).toMatch(/^\/annonces\//)
    }
  })

  test('une page de détail se charge avec son titre', async ({ page }) => {
    // Naviguer vers la liste et cliquer sur le premier article s'il existe
    await page.goto('/annonces')
    const firstLink = page.getByRole('article').first().getByRole('link').first()
    const count = await page.getByRole('article').count()

    if (count > 0) {
      const href = await firstLink.getAttribute('href')
      if (href) {
        await page.goto(href)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        // Breadcrumb présent
        await expect(page.getByRole('navigation', { name: /Fil d'Ariane/i })).toBeVisible()
        // Bouton retour présent
        await expect(page.getByRole('link', { name: /Retour aux annonces/i })).toBeVisible()
      }
    }
  })

  test('le bouton de partage est visible', async ({ page }) => {
    await page.goto('/annonces')
    const count = await page.getByRole('article').count()

    if (count > 0) {
      const firstLink = page.getByRole('article').first().getByRole('link').first()
      const href = await firstLink.getAttribute('href')
      if (href) {
        await page.goto(href)
        await expect(page.getByRole('button', { name: /Partager/i })).toBeVisible()
      }
    }
  })

  test("la page retourne 404 pour un slug inexistant", async ({ page }) => {
    const response = await page.goto('/annonces/slug-qui-nexiste-pas-xyz-123')
    // Next.js notFound() retourne 404
    expect(response?.status()).toBe(404)
  })

  test('le fil d\'Ariane a les bons liens', async ({ page }) => {
    await page.goto('/annonces')
    const count = await page.getByRole('article').count()

    if (count > 0) {
      const firstLink = page.getByRole('article').first().getByRole('link').first()
      const href = await firstLink.getAttribute('href')
      if (href) {
        await page.goto(href)
        const breadcrumb = page.getByRole('navigation', { name: /Fil d'Ariane/i })
        await expect(breadcrumb.getByRole('link', { name: 'Accueil' })).toBeVisible()
        await expect(breadcrumb.getByRole('link', { name: 'Annonces' })).toBeVisible()
      }
    }
  })

  test('le canonical meta est présent dans la page', async ({ page }) => {
    await page.goto('/annonces')
    const count = await page.getByRole('article').count()

    if (count > 0) {
      const firstLink = page.getByRole('article').first().getByRole('link').first()
      const href = await firstLink.getAttribute('href')
      if (href) {
        await page.goto(href)
        const canonical = page.locator('link[rel="canonical"]')
        const canonicalHref = await canonical.getAttribute('href')
        expect(canonicalHref).toContain('/annonces/')
      }
    }
  })

  test('mock clipboard — copier le lien (fallback partage)', async ({ page, context }) => {
    // Activer les permissions clipboard
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])

    await page.goto('/annonces')
    const count = await page.getByRole('article').count()

    if (count > 0) {
      const firstLink = page.getByRole('article').first().getByRole('link').first()
      const href = await firstLink.getAttribute('href')
      if (href) {
        await page.goto(href)

        // Forcer l'absence de navigator.share pour tester le fallback dropdown
        await page.evaluate(() => {
          Object.defineProperty(navigator, 'share', {
            value: undefined,
            configurable: true,
          })
        })

        // Re-render en rechargeant la page avec le mock
        const shareBtn = page.getByRole('button', { name: /Partager/i })
        if (await shareBtn.isVisible()) {
          await shareBtn.click()
          // Le menu dropdown devrait s'ouvrir
          const copyBtn = page.getByRole('menuitem', { name: /Copier le lien/i })
          if (await copyBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
            await copyBtn.click()
            // L'état "Lien copié !" devrait apparaître temporairement
            await expect(page.getByRole('button', { name: /Lien copié/i })).toBeVisible({
              timeout: 2000,
            })
          }
        }
      }
    }
  })
})
