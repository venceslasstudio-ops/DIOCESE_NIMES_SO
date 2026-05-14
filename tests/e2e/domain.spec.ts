import { test, expect } from '@playwright/test'

const CANONICAL_HOST = 'nimes-sud.catholique.fr'

/**
 * Tests de domaine, SSL, HSTS, sitemap, robots, canonical (story 9.6).
 * Certains tests nécessitent la bascule DNS réelle ; skip en local si besoin.
 */
test.describe('Domaine canonique & sécurité (story 9.6)', () => {
  test('HSTS header présent avec preload', async ({ request }) => {
    const response = await request.get('/')
    const hsts = response.headers()['strict-transport-security'] ?? ''
    expect(hsts).toContain('max-age=')
    // max-age >= 31536000 (1 an)
    const match = /max-age=(\d+)/.exec(hsts)
    expect(match).not.toBeNull()
    if (match) {
      expect(Number(match[1])).toBeGreaterThanOrEqual(31536000)
    }
    expect(hsts).toContain('includeSubDomains')
    expect(hsts).toContain('preload')
  })

  test('robots.txt contient Sitemap et disallow admin', async ({ request }) => {
    const response = await request.get('/robots.txt')
    expect(response.status()).toBe(200)
    const body = await response.text()
    expect(body).toContain('User-agent: *')
    expect(body).toContain('Disallow: /admin')
    expect(body).toContain(`Sitemap: https://${CANONICAL_HOST}/sitemap.xml`)
  })

  test('sitemap.xml retourne index 200', async ({ request }) => {
    const response = await request.get('/sitemap.xml')
    expect(response.status()).toBe(200)
    const body = await response.text()
    expect(body).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(body).toContain('<sitemapindex')
  })

  test('manifest.json a start_url canonique absolu', async ({ request }) => {
    const response = await request.get('/manifest.json')
    expect(response.status()).toBe(200)
    const manifest = (await response.json()) as Record<string, unknown>
    expect(manifest.start_url).toBe(`https://${CANONICAL_HOST}/`)
    expect(manifest.id).toBe(`https://${CANONICAL_HOST}/`)
  })

  test('X-Robots-Tag noindex sur /i/ (QR scan)', async ({ request }) => {
    const response = await request.get('/i/test-code')
    expect(response.status()).toBe(200)
    const tag = response.headers()['x-robots-tag'] ?? ''
    expect(tag).toContain('noindex')
  })
})
