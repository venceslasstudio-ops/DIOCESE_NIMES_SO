import { test, expect } from '@playwright/test'

const PUBLIC_PAGES = ['/', '/prier', '/communaute', '/legal/confidentialite', '/connexion']

for (const path of PUBLIC_PAGES) {
  test(`CSP header present on ${path}`, async ({ page }) => {
    const response = await page.goto(path)
    expect(response).not.toBeNull()
    const csp =
      response!.headers()['content-security-policy-report-only'] ??
      response!.headers()['content-security-policy']
    expect(csp).toBeTruthy()
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain('upgrade-insecure-requests')
  })

  test(`nonce is present and dynamic on ${path}`, async ({ page }) => {
    const r1 = await page.goto(path)
    const nonce1 = await page.evaluate(() =>
      document.querySelector('script[nonce]')?.getAttribute('nonce'),
    )
    expect(nonce1).toBeTruthy()

    const r2 = await page.goto(path)
    const nonce2 = await page.evaluate(() =>
      document.querySelector('script[nonce]')?.getAttribute('nonce'),
    )
    expect(nonce2).toBeTruthy()
    expect(nonce1).not.toBe(nonce2)
  })
}
