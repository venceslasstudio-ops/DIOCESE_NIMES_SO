/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'
import { SignJWT } from 'jose'

// Définir les variables d'environnement avant d'importer les modules qui l'utilisent
process.env.INSCRIPTION_CANCEL_SECRET =
  'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2'
process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000'
process.env.DATABASE_URL = 'postgresql://localhost:5432/test'
process.env.PAYLOAD_SECRET = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2'

import { generateCancelToken, verifyCancelToken } from '@/lib/email/cancel-token'
import { GET } from '@/app/api/inscription/cancel/[token]/route'

// Mock variables hoisted before vi.mock factories
const { mockKV } = vi.hoisted(() => ({
  mockKV: { get: vi.fn(), put: vi.fn() },
}))

const { mockPayload } = vi.hoisted(() => ({
  mockPayload: { findByID: vi.fn(), update: vi.fn() },
}))

// Mock rate-limit
vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi
    .fn()
    .mockResolvedValue({ allowed: true, remaining: 5, retryAfterSeconds: 0 }),
}))

// Mock getCloudflareContext + KV
vi.mock('@opennextjs/cloudflare', () => ({
  getCloudflareContext: vi.fn(() => ({ env: { RATE_LIMIT_KV: mockKV } })),
}))

// Mock payload
vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn().mockResolvedValue(mockPayload),
}))

// Mock logger
const { mockLoggerFns } = vi.hoisted(() => ({
  mockLoggerFns: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    ...mockLoggerFns,
    child: vi.fn().mockReturnValue(mockLoggerFns),
  },
  getLogger: vi.fn().mockReturnValue(mockLoggerFns),
}))

describe('cancel token', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('génère et vérifie un token valide', async () => {
    const token = await generateCancelToken(42, 'user-123')
    const payload = await verifyCancelToken(token)
    expect(payload.inscriptionId).toBe('42')
    expect(payload.utilisateurId).toBe('user-123')
  })

  it('rejete un token avec une mauvaise signature', async () => {
    await expect(
      verifyCancelToken('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0ZXN0IjoxfQ.wrong-signature'),
    ).rejects.toThrow()
  })

  it('annule une inscription avec un token valide', async () => {
    const token = await generateCancelToken(42, '123')
    mockKV.get.mockResolvedValue(null)
    mockPayload.findByID.mockResolvedValue({
      id: 42,
      statut: 'active',
      utilisateur: { id: 123 },
      evenement: { id: 1, slug: 'test-event' },
    })
    mockPayload.update.mockResolvedValue({ id: 42, statut: 'annulee' })

    const req = new NextRequest('http://localhost/api/inscription/cancel/' + token)
    const res = await GET(req, { params: Promise.resolve({ token }) })

    expect(res.status).toBe(302)
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'inscriptions',
        id: 42,
        data: { statut: 'annulee' },
      }),
    )
  })

  it('rejete un token déjà utilisé (KV)', async () => {
    const token = await generateCancelToken(42, 'user-123')
    mockKV.get.mockResolvedValue(JSON.stringify(['42']))

    const req = new NextRequest('http://localhost/api/inscription/cancel/' + token)
    const res = await GET(req, { params: Promise.resolve({ token }) })

    expect(res.status).toBe(400)
  })

  it('rejete un token avec inscription déjà annulée', async () => {
    const token = await generateCancelToken(42, 'user-123')
    mockKV.get.mockResolvedValue(null)
    mockPayload.findByID.mockResolvedValue({
      id: 42,
      statut: 'annulee',
      utilisateur: { id: 123 },
    })

    const req = new NextRequest('http://localhost/api/inscription/cancel/' + token)
    const res = await GET(req, { params: Promise.resolve({ token }) })

    expect(res.status).toBe(400)
  })

  it('rejete un token expiré', async () => {
    const secret = new TextEncoder().encode(process.env.INSCRIPTION_CANCEL_SECRET)
    const expiredToken = await new SignJWT({ inscriptionId: '42', utilisateurId: 'user-123' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt(Math.floor(Date.now() / 1000) - 3600 * 24 * 8)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 10)
      .sign(secret)

    mockKV.get.mockResolvedValue(null)
    mockPayload.findByID.mockResolvedValue({
      id: 42,
      statut: 'active',
      utilisateur: { id: 123 },
      evenement: { id: 1, slug: 'test-event' },
    })

    const req = new NextRequest('http://localhost/api/inscription/cancel/' + expiredToken)
    const res = await GET(req, { params: Promise.resolve({ token: expiredToken }) })

    expect(res.status).toBe(400)
  })
})
