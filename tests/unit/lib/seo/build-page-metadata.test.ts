import { describe, it, expect, vi } from 'vitest'

vi.mock('../../../../lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.catholique.fr' }),
}))

import { buildPageMetadata } from '../../../../lib/seo/build-page-metadata'

describe('buildPageMetadata — image HTTPS enforcement', () => {
  it('garde une URL https', () => {
    const meta = buildPageMetadata({
      title: 'Test',
      description: 'desc',
      canonical: '/test',
      image: 'https://cdn.example.com/og.png',
    })
    const og = meta.openGraph as { images?: { url: string }[] } | undefined
    expect(og?.images?.[0]?.url).toBe('https://cdn.example.com/og.png')
  })

  it('rejette une URL http (pas de mixed content)', () => {
    const meta = buildPageMetadata({
      title: 'Test',
      description: 'desc',
      canonical: '/test',
      image: 'http://cdn.example.com/og.png',
    })
    const og = meta.openGraph as { images?: unknown[] } | undefined
    expect(og?.images).toBeUndefined()
  })

  it('rejette null / undefined', () => {
    const meta = buildPageMetadata({
      title: 'Test',
      description: 'desc',
      canonical: '/test',
      image: null,
    })
    const og = meta.openGraph as { images?: unknown[] } | undefined
    expect(og?.images).toBeUndefined()
  })
})
