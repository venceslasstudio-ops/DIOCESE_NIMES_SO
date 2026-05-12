import { describe, it, expect } from 'vitest'

import { buildUrlEntry } from '@/lib/sitemap/build-url-entry'

describe('buildUrlEntry', () => {
  it('construit une URL de base', () => {
    const xml = buildUrlEntry({ loc: 'https://example.com/page' })
    expect(xml).toContain('<loc>https://example.com/page</loc>')
    expect(xml).toContain('<url>')
    expect(xml).toContain('</url>')
  })

  it('echappe les caracteres XML speciaux dans loc', () => {
    const xml = buildUrlEntry({ loc: 'https://example.com?a=1&b=2' })
    expect(xml).toContain('<loc>https://example.com?a=1&amp;b=2</loc>')
  })

  it('echappe les chevrons et guillemets', () => {
    const xml = buildUrlEntry({ loc: 'https://example.com/"test"' })
    expect(xml).toContain('&quot;test&quot;')
  })

  it('inclut lastmod, changefreq et priority', () => {
    const xml = buildUrlEntry({
      loc: 'https://example.com/page',
      lastmod: '2026-05-12T18:30:00+02:00',
      changefreq: 'weekly',
      priority: 0.8,
    })
    expect(xml).toContain('<lastmod>2026-05-12T18:30:00+02:00</lastmod>')
    expect(xml).toContain('<changefreq>weekly</changefreq>')
    expect(xml).toContain('<priority>0.8</priority>')
  })

  it('supprime les caracteres de controle ASCII', () => {
    const xml = buildUrlEntry({ loc: 'https://example.com/page\x00\x01' })
    expect(xml).toContain('<loc>https://example.com/page</loc>')
  })

  it('formate priority avec une decimale', () => {
    const xml = buildUrlEntry({ loc: 'https://example.com', priority: 1 })
    expect(xml).toContain('<priority>1.0</priority>')
  })
})
