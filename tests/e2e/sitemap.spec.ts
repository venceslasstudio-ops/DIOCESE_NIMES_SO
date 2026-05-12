import { test, expect } from '@playwright/test'

test.describe('Sitemap & robots.txt e2e', () => {
  test('/sitemap.xml retourne XML 200', async ({ page }) => {
    const response = await page.goto('/sitemap.xml')
    expect(response?.status()).toBe(200)
    expect(response?.headers()['content-type']).toContain('application/xml')
    const body = await page.content()
    expect(body).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(body).toContain('<sitemapindex')
  })

  test('/robots.txt retourne text/plain 200', async ({ page }) => {
    const response = await page.goto('/robots.txt')
    expect(response?.status()).toBe(200)
    expect(response?.headers()['content-type']).toContain('text/plain')
    const body = await page.textContent('body')
    expect(body).toContain('User-agent: *')
    expect(body).toContain('Disallow: /admin')
    expect(body).toContain('Sitemap:')
  })

  test('crawl smoke : sitemap-static.xml contient des URLs 200', async ({ page, request }) => {
    const response = await request.get('/sitemap-static.xml')
    expect(response.status()).toBe(200)
    const body = await response.text()

    // Extraire jusqu\u0027\u00e0 5 URLs et les fetcher
    const locMatches = body.match(/<loc>([^<]+)<\/loc>/g) ?? []
    const urls = locMatches.slice(0, 5).map((m) => m.replace(/<\/?loc>/g, ''))

    expect(urls.length).toBeGreaterThan(0)

    for (const url of urls) {
      const res = await request.get(url)
      expect(res.status()).toBe(200)
    }
  })
})
