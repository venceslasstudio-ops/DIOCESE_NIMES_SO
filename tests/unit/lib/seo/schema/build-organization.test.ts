import { describe, it, expect } from 'vitest'
import { buildOrganization } from '../../../../../lib/seo/schema/build-organization'

describe('buildOrganization', () => {
  it('produit une Organization minimale', () => {
    const out = buildOrganization({ name: 'Test Org', url: 'https://example.com' })
    expect(out['@context']).toBe('https://schema.org')
    expect(out['@type']).toBe('Organization')
    expect(out.name).toBe('Test Org')
    expect(out.url).toBe('https://example.com')
  })

  it('inclut logo, image, description et sameAs', () => {
    const out = buildOrganization({
      name: 'Test',
      url: 'https://example.com',
      logo: 'https://example.com/logo.png',
      image: 'https://example.com/img.png',
      description: 'desc',
      sameAs: ['https://x.com/test'],
    })
    expect(out.logo).toBe('https://example.com/logo.png')
    expect(out.image).toBe('https://example.com/img.png')
    expect(out.description).toBe('desc')
    expect(out.sameAs).toEqual(['https://x.com/test'])
  })
})
