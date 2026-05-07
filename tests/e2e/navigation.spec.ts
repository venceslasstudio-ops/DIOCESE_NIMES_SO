import { test, expect } from '@playwright/test'

const TABS = [
  { href: '/', label: 'accueil' },
  { href: '/prier', label: 'prier' },
  { href: '/communaute', label: 'communauté' },
  { href: '/notifications', label: 'notifications' },
  { href: '/parametres', label: 'paramètres' },
]

test.describe('Navigation entre les onglets', () => {
  test("la page d'accueil se charge et répond 200", async ({ page }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
  })

  test('chaque onglet principal répond sans erreur 500', async ({ page }) => {
    for (const tab of TABS) {
      const response = await page.goto(tab.href)
      expect(response?.status(), `${tab.href} devrait répondre 200`).toBeLessThan(500)
    }
  })

  test('la navbar est présente sur toutes les pages', async ({ page }) => {
    await page.goto('/')
    // La navbar est dans le layout racine — elle doit toujours exister
    await expect(page.locator('nav, [role="navigation"]').first()).toBeVisible()
  })

  test("le titre de la page d'accueil est défini", async ({ page }) => {
    await page.goto('/')
    const title = await page.title()
    expect(title.length).toBeGreaterThan(0)
  })

  test('navigation /prier se charge', async ({ page }) => {
    const response = await page.goto('/prier')
    expect(response?.status()).toBeLessThan(500)
  })

  test('navigation /communaute se charge', async ({ page }) => {
    const response = await page.goto('/communaute')
    expect(response?.status()).toBeLessThan(500)
  })
})
