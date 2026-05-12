import { describe, it, expect, vi } from 'vitest'
import { buildCanonical } from '../../../../lib/seo/build-canonical'

vi.mock('../../../../lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.catholique.fr' }),
}))

describe('buildCanonical', () => {
  it('retourne la racine sans trailing slash', () => {
    expect(buildCanonical('/')).toBe('https://nimes-sud.catholique.fr/')
  })

  it('strip le trailing slash', () => {
    expect(buildCanonical('/annonces/')).toBe('https://nimes-sud.catholique.fr/annonces')
  })

  it('construit une URL complète', () => {
    expect(buildCanonical('/annonces/mon-slug')).toBe(
      'https://nimes-sud.catholique.fr/annonces/mon-slug',
    )
  })
})
