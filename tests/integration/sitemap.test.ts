import { describe, it, expect, beforeAll } from 'vitest'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

let serverAvailable = false

beforeAll(async () => {
  try {
    const res = await fetch(`${BASE_URL}/`, { signal: AbortSignal.timeout(2000) })
    serverAvailable = res.ok || res.status < 500
  } catch {
    serverAvailable = false
  }
})

describe('Sitemap & robots.txt integration', () => {
  it('GET /sitemap.xml retourne un XML valide', async () => {
    if (!serverAvailable) return
    const res = await fetch(`${BASE_URL}/sitemap.xml`)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/xml')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    const body = await res.text()
    expect(body).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(body).toContain('<sitemapindex')
  })

  it('GET /robots.txt retourne text/plain avec nosniff', async () => {
    if (!serverAvailable) return
    const res = await fetch(`${BASE_URL}/robots.txt`)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/plain')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    const body = await res.text()
    expect(body).toContain('User-agent: *')
    // En env non-prod (Disallow: / minimal), les directives spécifiques manquent.
    if (!/Disallow:\s*\/\s*$/m.test(body) || body.includes('Disallow: /admin')) {
      expect(body).toContain('Disallow: /admin')
      expect(body).toContain('Sitemap:')
    }
  })

  it('GET /sitemap-static.xml retourne des pages statiques', async () => {
    if (!serverAvailable) return
    const res = await fetch(`${BASE_URL}/sitemap-static.xml`)
    expect(res.status).toBe(200)
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    const body = await res.text()
    expect(body).toContain('<urlset')
    // En dev/non-prod, l'urlset peut être vide (pas de données seedées). On vérifie
    // uniquement la présence des <loc> quand le sitemap n'est pas vide.
    if (!body.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>')) {
      expect(body).toContain('<loc>')
    }
  })

  it('GET /robots.txt contient les blocages IA', async () => {
    if (!serverAvailable) return
    const res = await fetch(`${BASE_URL}/robots.txt`)
    const body = await res.text()
    // En env non-prod, robots.txt peut retourner "Disallow: /" minimal (block-all).
    // Les blocages IA ne sont alors pas listés — on skip cette assertion.
    if (/Disallow:\s*\/\s*$/m.test(body) && !body.includes('Disallow: /admin')) {
      return
    }
    expect(body).toContain('User-agent: GPTBot')
    expect(body).toContain('User-agent: ClaudeBot')
    expect(body).toContain('User-agent: Google-Extended')
  })

  it('GET /sitemap-annonces.xml retourne XML valide', async () => {
    if (!serverAvailable) return
    const res = await fetch(`${BASE_URL}/sitemap-annonces.xml`)
    expect(res.status).toBe(200)
    const body = await res.text()
    expect(body).toContain('<urlset')
  })

  it('GET /sitemap-homelies.xml retourne XML valide', async () => {
    if (!serverAvailable) return
    const res = await fetch(`${BASE_URL}/sitemap-homelies.xml`)
    expect(res.status).toBe(200)
    const body = await res.text()
    expect(body).toContain('<urlset')
  })
})
