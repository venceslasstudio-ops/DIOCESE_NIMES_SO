/**
 * Régression : la "bulle" (pill) doit s'afficher sur mobile, indépendamment
 * de la disponibilité de WebGL. Sur l'iPhone réel, WebGL peut échouer pour
 * diverses raisons (low-power mode, vieux iOS, GPU process tué) — la pill,
 * qui est un DIV positionné en JS, devait donc ne plus être gated derrière
 * la boucle WebGL.
 */
import { test, expect } from '@playwright/test'

async function getPillRect(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const nav = document.querySelector('#main-nav')
    const pill = nav?.children[0] as HTMLElement | undefined
    if (!pill) return null
    const r = pill.getBoundingClientRect()
    const style = window.getComputedStyle(pill)
    return {
      width: r.width,
      height: r.height,
      x: r.x,
      y: r.y,
      cssWidth: style.width,
      transform: style.transform,
    }
  })
}

test.describe('navbar — pill visible sur mobile', () => {
  test('pill positionnée avec largeur > 0 en mode WebGL (Mobile Safari)', async ({ page }) => {
    await page.goto('/connexion')
    await page.waitForTimeout(1500)
    const rect = await getPillRect(page)
    expect(rect).not.toBeNull()
    expect(rect!.width).toBeGreaterThan(20)
    expect(rect!.height).toBeGreaterThan(20)
    expect(rect!.transform).not.toBe('none')
  })

  test('pill positionnée avec largeur > 0 même quand WebGL est désactivé', async ({ page }) => {
    // Simule une init WebGL qui échoue (low-power, GPU process killed…)
    await page.addInitScript(() => {
      window.sessionStorage.setItem('navbar:webgl-capability', 'css-fallback')
    })
    await page.goto('/connexion')
    await page.waitForTimeout(1500)
    const rect = await getPillRect(page)
    expect(rect).not.toBeNull()
    expect(rect!.width).toBeGreaterThan(20)
    expect(rect!.height).toBeGreaterThan(20)
    expect(rect!.transform).not.toBe('none')
  })
})
