import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'

// ─── Env mocks (doivent être hoisted avant tout import qui touche getEnv) ───
vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://localhost:5432/test',
    PAYLOAD_SECRET: 'a'.repeat(32),
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    S3_BUCKET_MEDIAS: 'medias',
    SUPABASE_URL: 'http://localhost:54321',
    SUPABASE_SECRET_KEY: 'test-secret',
    SUPABASE_PUBLISHABLE_KEY: 'test-key',
  }),
  getSupabasePublicConfig: () => ({ url: 'http://localhost:54321', key: 'test-key' }),
  getSupabaseSecretKey: () => 'test-secret',
}))

const mockFind = vi.fn()
const mockUpdate = vi.fn()
const mockCreate = vi.fn()

vi.mock('payload', () => ({
  getPayload: vi.fn(() =>
    Promise.resolve({
      find: mockFind,
      update: mockUpdate,
      create: mockCreate,
    }),
  ),
  buildConfig: vi.fn((config: unknown) => config),
}))

import { GET, PATCH } from '@/app/api/profile/me/route'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { NextRequest } from 'next/server'

vi.mock('@/lib/auth/getCurrentUser')
vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(() => Promise.resolve({ allowed: true, retryAfterSeconds: 0 })),
}))

describe('GET /api/profile/me', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(checkKVRateLimit as Mock).mockResolvedValue({ allowed: true, retryAfterSeconds: 0 })
  })

  it('returns 401 when not authenticated', async () => {
    ;(getCurrentUser as Mock).mockResolvedValue(null)
    const req = new NextRequest('http://localhost/api/profile/me')
    const res = await GET(req)
    expect(res.status).toBe(401)
    const body = (await res.json()) as { error: string }
    expect(body.error).toBe('Non autorisé')
  })

  it('returns serialized profile when authenticated', async () => {
    const user = {
      id: 1,
      nom: 'Jean Dupont',
      email: 'jean@test.com',
      supabase_uid: 'uid-1',
      photoUrl: null,
      photoSaintSlug: null,
      paroisse: null,
      bio: null,
      champsCustom: null,
      role: 'paroissien',
      verifie: true,
      acceptedCguVersion: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    }
    ;(getCurrentUser as Mock).mockResolvedValue(user)
    mockFind.mockResolvedValue({ docs: [] })

    const req = new NextRequest('http://localhost/api/profile/me')
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { nom: string }
    expect(body.nom).toBe('Jean Dupont')
  })
})

describe('PATCH /api/profile/me', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(checkKVRateLimit as Mock).mockResolvedValue({ allowed: true, retryAfterSeconds: 0 })
  })

  it('returns 401 when not authenticated', async () => {
    ;(getCurrentUser as Mock).mockResolvedValue(null)
    const req = new NextRequest('http://localhost/api/profile/me', {
      method: 'PATCH',
      body: JSON.stringify({ nom: 'New' }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(401)
  })

  it('rejects forbidden fields with 422', async () => {
    const user = { id: 1, nom: 'Jean', supabase_uid: 'uid-1' }
    ;(getCurrentUser as Mock).mockResolvedValue(user)
    const req = new NextRequest('http://localhost/api/profile/me', {
      method: 'PATCH',
      body: JSON.stringify({ nom: 'New', role: 'admin' }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(422)
    const body = (await res.json()) as { error: string }
    expect(body.error).toContain('modifiables')
  })

  it('rejects invalid paroisse with 422', async () => {
    const user = {
      id: 1,
      nom: 'Jean',
      supabase_uid: 'uid-1',
      email: 'jean@test.com',
      photoUrl: null,
      photoSaintSlug: null,
      paroisse: null,
      bio: null,
      champsCustom: null,
      role: 'utilisateur',
      verifie: true,
      acceptedCguVersion: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    }
    ;(getCurrentUser as Mock).mockResolvedValue(user)
    mockFind.mockResolvedValue({ docs: [] })

    const req = new NextRequest('http://localhost/api/profile/me', {
      method: 'PATCH',
      body: JSON.stringify({ paroisse: 99999 }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(422)
    const body = (await res.json()) as { error: string }
    expect(body.error).toContain('Paroisse invalide')
  })

  it('rejects external photoUrl with 422', async () => {
    const user = {
      id: 1,
      nom: 'Jean',
      supabase_uid: 'uid-1',
      email: 'jean@test.com',
      photoUrl: null,
      photoSaintSlug: null,
      paroisse: null,
      bio: null,
      champsCustom: null,
      role: 'utilisateur',
      verifie: true,
      acceptedCguVersion: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    }
    ;(getCurrentUser as Mock).mockResolvedValue(user)
    const req = new NextRequest('http://localhost/api/profile/me', {
      method: 'PATCH',
      body: JSON.stringify({ photoUrl: 'https://evil.com/photo.jpg' }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(422)
    const body = (await res.json()) as { error: string }
    expect(body.error).toContain('URL photo non autorisée')
  })

  it('rate-limits after 30 requests with 429', async () => {
    const user = {
      id: 1,
      nom: 'Jean',
      supabase_uid: 'uid-1',
      email: 'jean@test.com',
      photoUrl: null,
      photoSaintSlug: null,
      paroisse: null,
      bio: null,
      champsCustom: null,
      role: 'utilisateur',
      verifie: true,
      acceptedCguVersion: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    }
    ;(getCurrentUser as Mock).mockResolvedValue(user)
    ;(checkKVRateLimit as Mock).mockResolvedValue({ allowed: false, retryAfterSeconds: 60 })

    const req = new NextRequest('http://localhost/api/profile/me', {
      method: 'PATCH',
      body: JSON.stringify({ nom: 'Jeanne' }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('60')
  })

  it('sanitizes XSS in bio', async () => {
    const user = {
      id: 1,
      nom: 'Jean',
      supabase_uid: 'uid-1',
      email: 'jean@test.com',
      photoUrl: null,
      photoSaintSlug: null,
      paroisse: null,
      bio: null,
      champsCustom: null,
      role: 'utilisateur',
      verifie: true,
      acceptedCguVersion: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    }
    ;(getCurrentUser as Mock).mockResolvedValue(user)
    mockUpdate.mockResolvedValue({ ...user, bio: '<p>hello</p>' })

    const req = new NextRequest('http://localhost/api/profile/me', {
      method: 'PATCH',
      body: JSON.stringify({ bio: '<script>alert(1)</script>hello' }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { bio: string | null }
    expect(body.bio).not.toContain('<script>')
    expect(body.bio).toContain('hello')
  })

  it('accepts valid partial update', async () => {
    const user = {
      id: 1,
      nom: 'Jean',
      supabase_uid: 'uid-1',
      email: 'jean@test.com',
      photoUrl: null,
      photoSaintSlug: null,
      paroisse: null,
      bio: null,
      champsCustom: null,
      role: 'paroissien',
      verifie: true,
      acceptedCguVersion: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    }
    ;(getCurrentUser as Mock).mockResolvedValue(user)
    mockFind.mockResolvedValue({ docs: [] })
    mockUpdate.mockResolvedValue({ ...user, nom: 'Jeanne' })

    const req = new NextRequest('http://localhost/api/profile/me', {
      method: 'PATCH',
      body: JSON.stringify({ nom: 'Jeanne' }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { nom: string }
    expect(body.nom).toBe('Jeanne')
  })
})
