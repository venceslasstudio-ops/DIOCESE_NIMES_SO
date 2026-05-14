import { describe, it, expect } from 'vitest'

import {
  isAllowedOriginPublic,
  isAllowedOriginPrivate,
  resolveAllowedOrigin,
} from '@/lib/cors/origin'

describe('CORS origin helpers (story 9.6)', () => {
  const siteUrl = 'https://nimes-sud.catholique.fr'

  describe('isAllowedOriginPublic', () => {
    it('accepte le site canonique', () => {
      expect(isAllowedOriginPublic('https://nimes-sud.catholique.fr', siteUrl)).toBe(true)
    })

    it('accepte les previews Cloudflare Pages', () => {
      expect(isAllowedOriginPublic('https://feat-foo.paroisse-nimes-sud.pages.dev', siteUrl)).toBe(
        true,
      )
      expect(isAllowedOriginPublic('https://paroisse-nimes-sud.pages.dev', siteUrl)).toBe(true)
    })

    it('accepte localhost en dev', () => {
      expect(isAllowedOriginPublic('http://localhost:3000', siteUrl)).toBe(true)
      expect(isAllowedOriginPublic('http://127.0.0.1:3000', siteUrl)).toBe(true)
    })

    it('rejette une origine externe', () => {
      expect(isAllowedOriginPublic('https://evil.com', siteUrl)).toBe(false)
      expect(isAllowedOriginPublic('https://nimes-catholique.fr', siteUrl)).toBe(false)
    })

    it('accepte origin null/vide', () => {
      expect(isAllowedOriginPublic(null, siteUrl)).toBe(true)
    })
  })

  describe('isAllowedOriginPrivate', () => {
    it('accepte le site canonique', () => {
      expect(isAllowedOriginPrivate('https://nimes-sud.catholique.fr', siteUrl)).toBe(true)
    })

    it('rejette les previews Cloudflare Pages', () => {
      expect(isAllowedOriginPrivate('https://feat-foo.paroisse-nimes-sud.pages.dev', siteUrl)).toBe(
        false,
      )
      expect(isAllowedOriginPrivate('https://paroisse-nimes-sud.pages.dev', siteUrl)).toBe(false)
    })

    it('accepte localhost en dev', () => {
      expect(isAllowedOriginPrivate('http://localhost:3000', siteUrl)).toBe(true)
    })

    it('rejette une origine externe', () => {
      expect(isAllowedOriginPrivate('https://evil.com', siteUrl)).toBe(false)
    })

    it('accepte origin null/vide', () => {
      expect(isAllowedOriginPrivate(null, siteUrl)).toBe(true)
    })
  })

  describe('resolveAllowedOrigin', () => {
    it('public : retourne origin autorisée', () => {
      expect(
        resolveAllowedOrigin('https://feat-foo.paroisse-nimes-sud.pages.dev', siteUrl, 'public'),
      ).toBe('https://feat-foo.paroisse-nimes-sud.pages.dev')
    })

    it('public : retourne siteUrl si origin non autorisée', () => {
      expect(resolveAllowedOrigin('https://evil.com', siteUrl, 'public')).toBe(siteUrl)
    })

    it('private : retourne siteUrl pour preview', () => {
      expect(
        resolveAllowedOrigin('https://feat-foo.paroisse-nimes-sud.pages.dev', siteUrl, 'private'),
      ).toBe(siteUrl)
    })

    it('private : retourne origin pour site canonique', () => {
      expect(resolveAllowedOrigin(siteUrl, siteUrl, 'private')).toBe(siteUrl)
    })
  })
})
