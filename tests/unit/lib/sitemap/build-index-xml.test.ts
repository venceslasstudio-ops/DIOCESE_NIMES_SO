import { describe, it, expect } from 'vitest'

import { buildIndexXml } from '@/lib/sitemap/build-index-xml'

describe('buildIndexXml', () => {
  it('construit un index avec une entree', () => {
    const xml = buildIndexXml(
      [{ loc: 'https://example.com/sitemap-1.xml', lastmod: '2026-05-12T18:30:00+02:00' }],
      'https://example.com',
    )
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(xml).toContain('<sitemapindex')
    expect(xml).toContain('<loc>https://example.com/sitemap-1.xml</loc>')
    expect(xml).toContain('<lastmod>2026-05-12T18:30:00+02:00</lastmod>')
  })

  it('echappe les caracteres XML dans loc et lastmod', () => {
    const xml = buildIndexXml(
      [{ loc: 'https://example.com?a=1&b=2', lastmod: '2026-05-12T18:30:00+02:00' }],
      'https://example.com',
    )
    expect(xml).toContain('<loc>https://example.com?a=1&amp;b=2</loc>')
  })

  it('echappe les chevrons dans loc', () => {
    const xml = buildIndexXml([{ loc: 'https://example.com/"test"' }], 'https://example.com')
    expect(xml).toContain('&quot;test&quot;')
  })

  it('retourne un index vide quand aucune entree', () => {
    const xml = buildIndexXml([], 'https://example.com')
    expect(xml).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</sitemapindex>',
    )
  })

  it('prefixe les loc relatifs avec baseUrl', () => {
    const xml = buildIndexXml([{ loc: '/sitemap-1.xml' }], 'https://example.com')
    expect(xml).toContain('<loc>https://example.com/sitemap-1.xml</loc>')
  })
})
