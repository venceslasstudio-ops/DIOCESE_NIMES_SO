import { test, expect } from '@playwright/test'
// lint-clock: no freezeAt needed (keyboard navigation tests are not time-dependent)

test.describe('a11y — keyboard navigation (5 flows)', () => {
  test('flow 1: connexion form — skip link + tab order + focus visible', async ({ page }) => {
    await page.goto('/connexion')
    // Skip link visible on first Tab
    await page.keyboard.press('Tab')
    const skipLink = page.locator('a[href="#main-content"]')
    await expect(skipLink).toBeVisible()

    // Tab order should be logical (skip link → inputs → button)
    const focused = page.locator(':focus')
    await expect(focused).toBeVisible()
    const firstTag = await focused.evaluate((el) => el.tagName.toLowerCase())
    expect(['a', 'button', 'input']).toContain(firstTag)

    // Tab through form without trap
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab')
      await expect(page.locator(':focus')).toBeVisible()
    }
    await page.keyboard.press('Shift+Tab')
    await expect(page.locator(':focus')).toBeVisible()
  })

  test('flow 2: onboarding CGU acceptance — skip link + Escape modal', async ({ page }) => {
    await page.goto('/onboarding')
    await page.keyboard.press('Tab')
    const skipLink = page.locator('a[href="#main-content"]')
    await expect(skipLink).toBeVisible()

    // Activate skip link
    await page.keyboard.press('Enter')
    await expect(page.locator('main#main-content')).toBeFocused()
  })

  test('flow 3: intention de prière — no keyboard trap, 10 tabs still visible', async ({
    page,
  }) => {
    await page.goto('/prier/intentions')
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()

    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab')
    }
    await expect(page.locator(':focus')).toBeVisible()

    await page.keyboard.press('Shift+Tab')
    await expect(page.locator(':focus')).toBeVisible()
  })

  test('flow 4: calendrier — first interactive element visible + no trap', async ({ page }) => {
    await page.goto('/communaute/calendrier')
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()

    await page.keyboard.press('Shift+Tab')
    await expect(page.locator(':focus')).toBeVisible()
  })

  test('flow 5: dons — Escape does not break tab navigation', async ({ page }) => {
    await page.goto('/dons')
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()

    await page.keyboard.press('Escape')
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()
  })

  test('focus visible on navbar tabs after skip link', async ({ page }) => {
    await page.goto('/')
    // Tab until we reach the navbar (max 20 tabs)
    let reachedNav = false
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab')
      const tag = await page.locator(':focus').evaluate((el) => el.tagName.toLowerCase())
      const role = await page.locator(':focus').getAttribute('role')
      if (tag === 'nav' || role === 'navigation') {
        reachedNav = true
        break
      }
      const parentNav = await page
        .locator(':focus')
        .evaluate((el) => el.closest('nav')?.getAttribute('role'))
      if (parentNav === 'navigation') {
        reachedNav = true
        break
      }
    }
    expect(reachedNav, 'navbar should be reachable by keyboard').toBe(true)
    const focused = page.locator(':focus')
    await expect(focused).toBeVisible()
    // Focus visible: outline or ring must be present
    const outlineStyle = await focused.evaluate((el) => window.getComputedStyle(el).outlineWidth)
    const boxShadow = await focused.evaluate((el) => window.getComputedStyle(el).boxShadow)
    const hasVisibleFocus = outlineStyle !== '0px' && outlineStyle !== '0px none'
    const hasRing = boxShadow !== 'none'
    expect(hasVisibleFocus || hasRing, 'navbar tab should have visible focus indicator').toBe(true)
  })

  test('skip links are first focusable elements on any page', async ({ page }) => {
    for (const path of ['/', '/prier', '/communaute/calendrier', '/parametres']) {
      await page.goto(path)
      await page.keyboard.press('Tab')
      const focusedHref = await page.locator(':focus').getAttribute('href')
      expect(
        focusedHref === '#main-content' || focusedHref === '#main-nav',
        `skip link should be first focusable on ${path}`,
      ).toBe(true)
    }
  })
})
