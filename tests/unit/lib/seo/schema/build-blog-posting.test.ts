import { describe, it, expect } from 'vitest'
import { buildBlogPosting } from '../../../../../lib/seo/schema/build-blog-posting'

describe('buildBlogPosting', () => {
  it('produit un BlogPosting avec audio', () => {
    const out = buildBlogPosting({
      headline: 'Homélie',
      datePublished: '2026-05-01',
      audio: { contentUrl: 'https://example.com/audio.mp3', duration: 'PT15M' },
    })
    expect(out['@type']).toBe('BlogPosting')
    expect(out.audio).toEqual({
      '@type': 'AudioObject',
      contentUrl: 'https://example.com/audio.mp3',
      encodingFormat: 'audio/mpeg',
      duration: 'PT15M',
    })
  })
})
