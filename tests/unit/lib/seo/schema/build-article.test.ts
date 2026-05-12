import { describe, it, expect } from 'vitest'
import { buildArticle } from '../../../../../lib/seo/schema/build-article'

describe('buildArticle', () => {
  it('produit un Article minimal', () => {
    const out = buildArticle({ headline: 'Titre', datePublished: '2026-05-01' })
    expect(out['@type']).toBe('Article')
    expect(out.headline).toBe('Titre')
  })

  it('inclut publisher avec logo', () => {
    const out = buildArticle({
      headline: 'Titre',
      datePublished: '2026-05-01',
      publisher: { name: 'Paroisse', logo: 'https://example.com/logo.png' },
    })
    expect(out.publisher).toEqual({
      '@type': 'Organization',
      name: 'Paroisse',
      logo: { '@type': 'ImageObject', url: 'https://example.com/logo.png' },
    })
  })
})
