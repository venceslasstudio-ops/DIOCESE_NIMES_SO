import { test, expect } from '@playwright/test'

const EXPECTED_HEADERS = [
  { key: 'strict-transport-security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'cross-origin-opener-policy', value: 'same-origin' },
  { key: 'cross-origin-resource-policy', value: 'same-site' },
  { key: 'cross-origin-embedder-policy', value: 'credentialless' },
  { key: 'x-content-type-options', value: 'nosniff' },
  { key: 'referrer-policy', value: 'strict-origin-when-cross-origin' },
  { key: 'x-frame-options', value: 'DENY' },
  { key: 'x-dns-prefetch-control', value: 'on' },
  { key: 'origin-agent-cluster', value: '?1' },
]

test('security headers on homepage', async ({ page }) => {
  const response = await page.goto('/')
  expect(response).not.toBeNull()
  const headers = response!.headers()

  for (const { key, value } of EXPECTED_HEADERS) {
    expect(headers[key], `missing header: ${key}`).toBe(value)
  }

  // Permissions-Policy partial check (contains anti-FLoC/Topics)
  const pp = headers['permissions-policy']
  expect(pp).toBeTruthy()
  expect(pp).toContain('interest-cohort=()')
  expect(pp).toContain('browsing-topics=()')

  // No fingerprinting leaks
  expect(headers.server).toBeFalsy()
  expect(headers['x-powered-by']).toBeFalsy()
})

test('CSP report endpoint has no CSP header (avoid loop)', async ({ page }) => {
  const response = await page.goto('/api/csp-report')
  expect(response).not.toBeNull()
  const headers = response!.headers()
  expect(headers['content-security-policy']).toBeFalsy()
  expect(headers['content-security-policy-report-only']).toBeFalsy()
})
