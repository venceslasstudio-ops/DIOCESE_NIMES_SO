import { describe, it, expect, vi } from 'vitest'

// Mock env before importing sign-cookie
vi.mock('@/lib/env', () => ({
  getEnv: () => ({ COOKIE_SIGNING_SECRET: 'test-secret-32-chars-at-minimum-!!!' }),
}))

import { signCookieValue, verifyCookieValue } from '@/lib/security/sign-cookie'

describe('signCookieValue', () => {
  it('returns value.signature format', () => {
    const signed = signCookieValue('light')
    expect(signed).toContain('.')
    expect(signed.startsWith('light.')).toBe(true)
  })

  it('produces consistent signatures for the same value', () => {
    expect(signCookieValue('dark')).toBe(signCookieValue('dark'))
  })

  it('produces different signatures for different values', () => {
    expect(signCookieValue('light')).not.toBe(signCookieValue('dark'))
  })

  it('signature is 16 chars', () => {
    const signed = signCookieValue('auto')
    const sig = signed.split('.').pop() ?? ''
    expect(sig).toHaveLength(16)
  })
})

describe('verifyCookieValue', () => {
  it('returns original value for valid signed string', () => {
    const signed = signCookieValue('light')
    expect(verifyCookieValue(signed)).toBe('light')
  })

  it('returns null for tampered value', () => {
    const signed = signCookieValue('light')
    const tampered = 'dark.' + (signed.split('.')[1] ?? '')
    expect(verifyCookieValue(tampered)).toBeNull()
  })

  it('returns null for tampered signature', () => {
    const signed = signCookieValue('light')
    const value = signed.split('.')[0] ?? ''
    expect(verifyCookieValue(`${value}.tampered-sig123`)).toBeNull()
  })

  it('returns null for string without dot', () => {
    expect(verifyCookieValue('nodot')).toBeNull()
  })

  it('returns null for empty string', () => {
    expect(verifyCookieValue('')).toBeNull()
  })

  it('returns null for only dot', () => {
    expect(verifyCookieValue('.')).toBeNull()
  })

  it('round-trips all valid theme values', () => {
    for (const theme of ['light', 'dark', 'auto']) {
      const signed = signCookieValue(theme)
      expect(verifyCookieValue(signed)).toBe(theme)
    }
  })
})
