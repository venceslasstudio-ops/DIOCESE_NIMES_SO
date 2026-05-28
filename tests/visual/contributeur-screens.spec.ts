import { test, expect, type Page } from '@playwright/test'

// Visual smoke test for the contributor app screens. Captures full-page
// screenshots at 360×780 (iOS prototype size) so we can eyeball pixel
// fidelity against the Claude Design HTML mocks.

const PHONE = { width: 360, height: 780 } as const

const ROUTES: { name: string; path: string }[] = [
  { name: 'dashboard-pretre', path: '/c?role=pretre' },
  { name: 'dashboard-contributeur', path: '/c?role=contributeur' },
  { name: 'dashboard-moderateur', path: '/c?role=moderateur' },
  { name: 'dashboard-analytics', path: '/c?role=super' },
  { name: 'connexion', path: '/c/connexion' },
  { name: 'role', path: '/c/role' },
  { name: 'invitation', path: '/c/invitation' },
]

async function snap(page: Page, name: string) {
  // Wait for layout to settle (fonts, hydration, images)
  await page.evaluate(() => document.fonts?.ready)
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => undefined)
  await page.waitForTimeout(150)
  await page.screenshot({
    path: `tmp/contrib-screens/${name}.png`,
    fullPage: true,
    animations: 'disabled',
  })
}

for (const r of ROUTES) {
  test(`@contrib ${r.name}`, async ({ page }) => {
    await page.setViewportSize(PHONE)
    const res = await page.goto(r.path, { waitUntil: 'domcontentloaded' })
    expect(res?.ok(), `HTTP ${res?.status()} on ${r.path}`).toBe(true)
    await snap(page, r.name)
  })
}
