/**
 * tests/e2e/navbar-idle-animation.spec.ts
 *
 * Garde-fou pour la cause-racine "navbar figée sur mobile" :
 * vérifie qu'au repos (aucun mouvement de pointeur, aucune transition),
 * le canvas WebGL produit des frames qui diffèrent dans le temps grâce
 * au shimmer ambient piloté par u_time.
 *
 * Régression visée : si u_time est de nouveau orphelin dans le shader,
 * ou si la boucle RAF idle est bloquée, le test échoue avec deux frames
 * identiques.
 */
import { test, expect } from '@playwright/test'

test.describe('navbar — animation idle', () => {
  test('le shimmer ambient produit des frames différentes au repos', async ({ page }) => {
    await page.goto('/connexion')

    const canvas = page.locator('nav#main-nav canvas')
    await expect(canvas).toBeVisible({ timeout: 5000 })

    // Donne le temps au shader de compiler et au premier RAF de tirer
    await page.waitForTimeout(300)

    const buf1 = await canvas.screenshot({ animations: 'disabled' })
    await page.waitForTimeout(1500)
    const buf2 = await canvas.screenshot({ animations: 'disabled' })

    // Compte les octets différents — tolère 0 % de diff si le shader est
    // strictement déterministe (devrait avancer avec u_time).
    expect(buf1.byteLength).toBeGreaterThan(0)
    expect(buf2.byteLength).toBeGreaterThan(0)
    let diff = 0
    const len = Math.min(buf1.byteLength, buf2.byteLength)
    for (let i = 0; i < len; i++) {
      if (buf1[i] !== buf2[i]) diff++
    }
    // Even slight ambient shimmer change should produce > 0.1 % byte diff
    // across two captures spaced by 1.5s. Static fallback => diff ≈ 0.
    expect(diff).toBeGreaterThan(len * 0.001)
  })
})
