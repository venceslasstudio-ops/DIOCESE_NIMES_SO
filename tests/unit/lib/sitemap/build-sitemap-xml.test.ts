import { describe, it, expect } from 'vitest'

import { buildSitemapXml } from '@/lib/sitemap/build-sitemap-xml'

describe('buildSitemapXml', () => {
  it('construit un urlset vide correctement', () => {
    const xml = buildSitemapXml([])
    expect(xml).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>',
    )
  })

  it('construit un urlset avec une entree', () => {
    const xml = buildSitemapXml([
      {
        loc: 'https://example.com/page',
        lastmod: '2026-05-12',
        changefreq: 'weekly',
        priority: 0.8,
      },
    ])
    expect(xml).toContain('<urlset')
    expect(xml).toContain('<loc>https://example.com/page</loc>')
    expect(xml).toContain('<lastmod>2026-05-12</lastmod>')
    expect(xml).toContain('<changefreq>weekly</changefreq>')
    expect(xml).toContain('<priority>0.8</priority>')
    expect(xml).toContain('</urlset>')
  })

  it('ne produit pas de ligne vide superflue entre urlset et /urlset', () => {
    const xml = buildSitemapXml([])
    const lines = xml.split('\n')
    // Doit etre exactement 3 lignes : header, open, close
    expect(lines.length).toBe(3)
  })
})
