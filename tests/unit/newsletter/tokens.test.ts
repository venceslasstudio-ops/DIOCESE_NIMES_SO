import { describe, it, expect, vi } from 'vitest'

// Mock getEnv before importing tokens
vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    NEWSLETTER_TOKEN_SECRET: 'test-secret-at-least-32-characters-long',
    NEWSLETTER_IP_SALT: 'test-ip-salt-16ch',
  }),
}))

import {
  makeConfirmToken,
  verifyConfirmToken,
  isTokenExpired,
  hashIp,
  hashEmailForLog,
} from '@/lib/newsletter/tokens'

const BASE_DATE = new Date('2026-01-01T12:00:00.000Z')
const EMAIL = 'test@example.com'

describe('makeConfirmToken', () => {
  it('génère un token de 24 caractères', () => {
    const token = makeConfirmToken(EMAIL, BASE_DATE)
    expect(token).toHaveLength(24)
  })

  it('est déterministe (même entrée → même token)', () => {
    const t1 = makeConfirmToken(EMAIL, BASE_DATE)
    const t2 = makeConfirmToken(EMAIL, BASE_DATE)
    expect(t1).toBe(t2)
  })

  it('normalise email en minuscules', () => {
    const lower = makeConfirmToken('test@example.com', BASE_DATE)
    const upper = makeConfirmToken('TEST@EXAMPLE.COM', BASE_DATE)
    expect(lower).toBe(upper)
  })

  it('produit des tokens différents selon la date', () => {
    const t1 = makeConfirmToken(EMAIL, new Date('2026-01-01T12:00:00.000Z'))
    const t2 = makeConfirmToken(EMAIL, new Date('2026-01-02T12:00:00.000Z'))
    expect(t1).not.toBe(t2)
  })
})

describe('verifyConfirmToken', () => {
  it('valide le bon token', () => {
    const token = makeConfirmToken(EMAIL, BASE_DATE)
    expect(verifyConfirmToken(token, EMAIL, BASE_DATE)).toBe(true)
  })

  it('rejette un token modifié', () => {
    const token = makeConfirmToken(EMAIL, BASE_DATE)
    const tampered = token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a')
    expect(verifyConfirmToken(tampered, EMAIL, BASE_DATE)).toBe(false)
  })

  it('rejette un token pour un autre email', () => {
    const token = makeConfirmToken(EMAIL, BASE_DATE)
    expect(verifyConfirmToken(token, 'other@example.com', BASE_DATE)).toBe(false)
  })

  it('accepte email en majuscules (normalisation)', () => {
    const token = makeConfirmToken(EMAIL, BASE_DATE)
    expect(verifyConfirmToken(token, 'TEST@EXAMPLE.COM', BASE_DATE)).toBe(true)
  })
})

describe('isTokenExpired', () => {
  it('retourne false pour une date récente', () => {
    const recent = new Date(Date.now() - 3600 * 1000) // 1 h ago
    expect(isTokenExpired(recent)).toBe(false)
  })

  it('retourne true pour une date > 24h', () => {
    const old = new Date(Date.now() - 25 * 3600 * 1000)
    expect(isTokenExpired(old)).toBe(true)
  })

  it('retourne false à exactement 23h59', () => {
    const almostExpired = new Date(Date.now() - (24 * 3600 - 60) * 1000)
    expect(isTokenExpired(almostExpired)).toBe(false)
  })
})

describe('hashIp', () => {
  it('retourne une chaîne de 24 caractères', () => {
    expect(hashIp('192.168.1.1')).toHaveLength(24)
  })

  it('est déterministe', () => {
    expect(hashIp('127.0.0.1')).toBe(hashIp('127.0.0.1'))
  })

  it('ne contient pas le hash IP en clair', () => {
    const hash = hashIp('192.168.1.100')
    expect(hash).not.toContain('192.168')
  })
})

describe('hashEmailForLog', () => {
  it('retourne 12 caractères', () => {
    expect(hashEmailForLog(EMAIL)).toHaveLength(12)
  })

  it('ne contient pas email original en clair', () => {
    const hash = hashEmailForLog(EMAIL)
    expect(hash).not.toContain('@')
  })

  it('est déterministe et case-insensitive', () => {
    expect(hashEmailForLog('Test@Example.com')).toBe(hashEmailForLog('test@example.com'))
  })
})
