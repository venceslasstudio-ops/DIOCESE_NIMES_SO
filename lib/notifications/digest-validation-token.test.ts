/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    DIGEST_VALIDATION_TOKEN_SECRET: 'test-secret-32chars-aaaaaaaaaaaaaaaa',
    SITE_URL: 'https://nimes-sud.catholique.fr',
    NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.catholique.fr',
  })),
}))

// Import AFTER mock setup
const { makeValidationToken, verifyValidationToken, makeValidationUrl } =
  await import('./digest-validation-token')

describe('makeValidationToken', () => {
  it('retourne un token au format exp.sig', () => {
    const token = makeValidationToken(1, 42, 'validate')
    expect(token).toMatch(/^\d+\.[A-Za-z0-9_-]+$/)
  })

  it('le token contient une expiration future', () => {
    const before = Math.floor(Date.now() / 1000)
    const token = makeValidationToken(1, 42, 'validate')
    const exp = Number(token.split('.')[0])
    expect(exp).toBeGreaterThan(before + 23 * 3600)
    expect(exp).toBeLessThan(before + 25 * 3600)
  })

  it('deux actions différentes produisent des tokens différents', () => {
    const t1 = makeValidationToken(1, 42, 'validate')
    const t2 = makeValidationToken(1, 42, 'cancel')
    expect(t1).not.toBe(t2)
  })
})

describe('verifyValidationToken', () => {
  it('valide un token légitime', () => {
    const token = makeValidationToken(1, 42, 'validate')
    expect(verifyValidationToken(token, 1, 42, 'validate')).toBe(true)
  })

  it('rejette un token avec mauvais runId', () => {
    const token = makeValidationToken(1, 42, 'validate')
    expect(verifyValidationToken(token, 99, 42, 'validate')).toBe(false)
  })

  it('rejette un token avec mauvais userId', () => {
    const token = makeValidationToken(1, 42, 'validate')
    expect(verifyValidationToken(token, 1, 99, 'validate')).toBe(false)
  })

  it('rejette un token avec mauvaise action', () => {
    const token = makeValidationToken(1, 42, 'validate')
    expect(verifyValidationToken(token, 1, 42, 'cancel')).toBe(false)
  })

  it('rejette un token vide', () => {
    expect(verifyValidationToken('', 1, 42, 'validate')).toBe(false)
  })

  it('rejette un token sans point séparateur', () => {
    expect(verifyValidationToken('notokenformat', 1, 42, 'validate')).toBe(false)
  })

  it('rejette un token expiré', async () => {
    // Token avec expiration dans le passé
    const pastExp = Math.floor(Date.now() / 1000) - 1
    const { createHmac } = await import('node:crypto')
    const secret = 'test-secret-32chars-aaaaaaaaaaaaaaaa'
    const sig = createHmac('sha256', secret)
      .update(`1:42:validate:${pastExp}`)
      .digest('base64url')
      .slice(0, 24)
    const expiredToken = `${pastExp}.${sig}`
    expect(verifyValidationToken(expiredToken, 1, 42, 'validate')).toBe(false)
  })

  it('rejette un token falsifié', () => {
    const token = makeValidationToken(1, 42, 'validate')
    const tampered = token.slice(0, -3) + 'XYZ'
    expect(verifyValidationToken(tampered, 1, 42, 'validate')).toBe(false)
  })
})

describe('makeValidationUrl', () => {
  it('génère une URL validate correcte', () => {
    const url = makeValidationUrl('https://example.com', 1, 42, 'validate')
    expect(url).toContain('/api/digest/validate')
    expect(url).toContain('runId=1')
    expect(url).toContain('token=')
  })

  it('génère une URL cancel correcte', () => {
    const url = makeValidationUrl('https://example.com', 1, 42, 'cancel')
    expect(url).toContain('/api/digest/cancel')
  })
})
