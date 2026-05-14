import { describe, it, expect } from 'vitest'
import { generateNonce, buildCspPolicy } from '@/lib/security/csp'

describe('lib/security/csp', () => {
  describe('generateNonce', () => {
    it('retourne une chaîne base64url de 32 bytes (~43 chars)', () => {
      const nonce = generateNonce()
      expect(nonce).toBeTruthy()
      expect(nonce.length).toBeGreaterThanOrEqual(40)
      expect(nonce.length).toBeLessThanOrEqual(50)
      expect(nonce).toMatch(/^[A-Za-z0-9_-]+$/)
    })

    it('retourne des nonces uniques entre appels', () => {
      const a = generateNonce()
      const b = generateNonce()
      expect(a).not.toBe(b)
    })
  })

  describe('buildCspPolicy', () => {
    it('inclut toutes les directives attendues en mode report-only', () => {
      const { headerName, value } = buildCspPolicy({ nonce: 'testnonce123', mode: 'report-only' })
      expect(headerName).toBe('Content-Security-Policy-Report-Only')
      expect(value).toContain("default-src 'self'")
      expect(value).toContain("script-src 'self' 'nonce-testnonce123' 'strict-dynamic'")
      expect(value).toContain("style-src 'self' 'unsafe-inline'")
      expect(value).toContain("img-src 'self' data: blob:")
      expect(value).toContain("connect-src 'self'")
      expect(value).toContain("frame-ancestors 'none'")
      expect(value).toContain("object-src 'none'")
      expect(value).toContain('upgrade-insecure-requests')
      expect(value).toContain('report-to csp-endpoint')
      expect(value).toContain('report-uri /api/csp-report')
    })

    it('utilise Content-Security-Policy en mode enforce', () => {
      const { headerName } = buildCspPolicy({ nonce: 'x', mode: 'enforce' })
      expect(headerName).toBe('Content-Security-Policy')
    })

    it('inclut les hosts tiers dans script-src', () => {
      const { value } = buildCspPolicy({ nonce: 'x', mode: 'report-only' })
      expect(value).toContain('https://plausible.io')
      expect(value).toContain('https://browser.sentry-cdn.com')
    })

    it('inclut les hosts tiers dans connect-src', () => {
      const { value } = buildCspPolicy({ nonce: 'x', mode: 'report-only' })
      expect(value).toContain('https://*.supabase.co')
      expect(value).toContain('wss://*.supabase.co')
      expect(value).toContain('https://api.aelf.org')
      expect(value).toContain('https://paroisse-nimes-sud-search.fly.dev')
    })
  })
})
