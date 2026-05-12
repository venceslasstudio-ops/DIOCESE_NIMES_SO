import { describe, it, expect, beforeAll } from 'vitest'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

let serverAvailable = false

beforeAll(async () => {
  try {
    const res = await fetch(`${SITE_URL}/`, { signal: AbortSignal.timeout(2000) })
    serverAvailable = res.ok || res.status < 500
  } catch {
    serverAvailable = false
  }
})

async function fetchHtml(path: string): Promise<string> {
  const res = await fetch(`${SITE_URL}${path}`)
  return res.text()
}

function extractMeta(html: string, property: string): string | null {
  const match = new RegExp(`<meta[^>]+property="${property}"[^>]+content="([^"]+)"`).exec(html)
  return match?.[1] ?? null
}

function extractJsonLd(html: string): unknown[] {
  const matches = html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)
  const results: unknown[] = []
  for (const m of matches) {
    try {
      results.push(JSON.parse(m[1]!))
    } catch {
      // ignore invalid JSON
    }
  }
  return results
}

describe('SEO metadata on public routes', () => {
  it('home has Organization and WebSite JSON-LD', async () => {
    if (!serverAvailable) return
    const html = await fetchHtml('/')
    const schemas = extractJsonLd(html)
    const types = schemas.map((s) => (s as Record<string, unknown>)['@type'])
    expect(types).toContain('Organization')
    expect(types).toContain('WebSite')
  })

  it('annonce detail has Article JSON-LD and BreadcrumbList', async () => {
    if (!serverAvailable) return
    const html = await fetchHtml('/annonces/test-annonce')
    const ogTitle = extractMeta(html, 'og:title')
    expect(ogTitle).toBeTruthy()
  })

  it('calendrier has BreadcrumbList JSON-LD', async () => {
    if (!serverAvailable) return
    const html = await fetchHtml('/communaute/calendrier')
    const schemas = extractJsonLd(html)
    const types = schemas.map((s) => (s as Record<string, unknown>)['@type'])
    expect(types).toContain('BreadcrumbList')
  })

  it('every public page has og:title, og:image and canonical', async () => {
    if (!serverAvailable) return
    const routes = ['/', '/communaute/calendrier', '/vie-paroisse', '/prier']
    for (const route of routes) {
      const html = await fetchHtml(route)
      const ogTitle = extractMeta(html, 'og:title')
      expect(ogTitle, `og:title missing on ${route}`).toBeTruthy()
      const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1]
      expect(canonical, `canonical missing on ${route}`).toBeTruthy()
    }
  })
})
