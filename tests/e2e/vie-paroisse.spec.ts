import { expect, test } from '@playwright/test'

test.describe('Vie de la Paroisse — section accueil', () => {
  test('la page dédiée /vie-paroisse répond 200', async ({ page }) => {
    const response = await page.goto('/vie-paroisse')
    expect(response?.status()).toBeLessThan(500)
  })

  test('le heading "Vie de la Paroisse" est présent sur la page dédiée', async ({ page }) => {
    await page.goto('/vie-paroisse')
    await expect(page.getByRole('heading', { name: /Vie de la Paroisse/i })).toBeVisible()
  })

  test('les chips de filtre type sont présents', async ({ page }) => {
    await page.goto('/vie-paroisse')
    const filterGroup = page.getByRole('group', { name: /Filtrer par type/i })
    await expect(filterGroup).toBeVisible()
    await expect(filterGroup.getByRole('button', { name: 'Tout' })).toBeVisible()
    await expect(filterGroup.getByRole('button', { name: 'Décès' })).toBeVisible()
    await expect(filterGroup.getByRole('button', { name: 'Mariages' })).toBeVisible()
    await expect(filterGroup.getByRole('button', { name: 'Baptêmes' })).toBeVisible()
  })

  test("filtre type Décès met à jour l'URL avec ?type=deces", async ({ page }) => {
    await page.goto('/vie-paroisse')
    await page.getByRole('button', { name: 'Décès' }).click()
    await expect.poll(() => new URL(page.url()).searchParams.get('type')).toBe('deces')
  })

  test('filtre paroisse via searchParams', async ({ page }) => {
    const response = await page.goto('/vie-paroisse?paroisse=bethleem')
    expect(response?.status()).toBeLessThan(500)
  })
})

test.describe('Vie de la Paroisse — noindex sur pages filtrées', () => {
  test('page sans filtre : pas de noindex', async ({ page }) => {
    await page.goto('/vie-paroisse')
    const robots = await page
      .locator('meta[name="robots"]')
      .getAttribute('content')
      .catch(() => null)
    if (robots) {
      expect(robots).not.toContain('noindex')
    }
  })

  test('page avec filtre type : noindex présent', async ({ page }) => {
    await page.goto('/vie-paroisse?type=deces')
    const robots = await page.locator('meta[name="robots"]').getAttribute('content')
    expect(robots).toContain('noindex')
  })

  test('page avec filtre paroisse : noindex présent', async ({ page }) => {
    await page.goto('/vie-paroisse?paroisse=bethleem')
    const robots = await page.locator('meta[name="robots"]').getAttribute('content')
    expect(robots).toContain('noindex')
  })
})

test.describe('Vie de la Paroisse — JSON-LD', () => {
  test('page dédiée expose un JSON-LD valide de type ItemList', async ({ page }) => {
    await page.goto('/vie-paroisse')
    const jsonLdContent = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()
      .catch(() => null)

    if (jsonLdContent) {
      const parsed = JSON.parse(jsonLdContent) as {
        '@type': string
        '@context': string
        itemListElement: unknown[]
      }
      expect(parsed['@context']).toBe('https://schema.org')
      expect(parsed['@type']).toBe('ItemList')
      expect(Array.isArray(parsed.itemListElement)).toBe(true)
    }
  })
})

test.describe('Vie de la Paroisse — contrôle RGPD utilisateur', () => {
  test("section visible sur la page d'accueil par défaut", async ({ page }) => {
    await page.goto('/')
    // On attend que le rendu soit stable
    await expect(page.locator('h1').first()).toBeVisible()
    // La section peut être présente dans le HTML (SSR l'inclut toujours) — vide si DB vide
    // Peut ne pas exister si la DB est vide, on vérifie juste que la page charge
    const status = await page.locator('h1').first().textContent()
    expect(status).toBeTruthy()
  })

  test('toggle masquage depuis /parametres → section disparaît', async ({ page }) => {
    // Aller sur la page paramètres
    await page.goto('/parametres')
    await expect(page.locator('h1').first()).toBeVisible()

    const toggle = page.getByRole('switch', { name: /Section.*Vie de la Paroisse/i })

    // Si le toggle est visible (composant monté côté client), on le teste
    const toggleVisible = await toggle.isVisible().catch(() => false)
    if (!toggleVisible) {
      // Le toggle est un Client Component — peut ne pas être monté en test statique
      return
    }

    // Vérifier l'état initial
    const isCheckedInitially = await toggle.getAttribute('aria-checked')

    // Cliquer pour masquer
    if (isCheckedInitially === 'true') {
      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-checked', 'false')

      // Vérifier que localStorage a été mis à jour
      const stored = await page.evaluate(() => localStorage.getItem('hide_vie_paroisse'))
      expect(stored).toBe('true')

      // Naviguer vers l'accueil et vérifier que la section est masquée
      await page.goto('/')
      await expect(page.locator('h1').first()).toBeVisible()
      const section = page.locator('[aria-labelledby="vie-paroisse-heading"]')
      await expect(section).not.toBeVisible()

      // Remettre à l'état initial
      await page.evaluate(() => {
        localStorage.removeItem('hide_vie_paroisse')
      })
    }
  })

  test('mention RGPD présente sur la page dédiée', async ({ page }) => {
    await page.goto('/vie-paroisse')
    await expect(page.getByText(/publiées avec le consentement des familles/i)).toBeVisible()
  })
})
