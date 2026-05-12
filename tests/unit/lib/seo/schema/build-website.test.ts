import { describe, it, expect } from 'vitest'
import { buildWebsite } from '../../../../../lib/seo/schema/build-website'

describe('buildWebsite', () => {
  it('produit un WebSite minimal', () => {
    const out = buildWebsite({ name: 'Paroisse NSO', url: 'https://example.com' })
    expect(out['@type']).toBe('WebSite')
    expect(out.potentialAction).toBeUndefined()
  })

  it('inclut SearchAction si searchUrl fourni', () => {
    const out = buildWebsite({
      name: 'Paroisse NSO',
      url: 'https://example.com',
      searchUrl: 'https://example.com/search?q={search_term_string}',
    })
    expect(out.potentialAction).toBeDefined()
    expect((out.potentialAction as Record<string, unknown>)['@type']).toBe('SearchAction')
  })
})
