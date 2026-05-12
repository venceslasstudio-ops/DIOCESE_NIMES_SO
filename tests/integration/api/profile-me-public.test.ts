import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'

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

describe('PATCH /api/profile/me — public profile fields', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(checkKVRateLimit as Mock).mockResolvedValue({ allowed: true, retryAfterSeconds: 0 })
  })

  it('allows staff to toggle publicProfile and generates slug', async () => {
    const user = {
      id: 1,
      nom: 'Père Jean',
      email: 'jean@test.com',
      supabase_uid: 'uid-1',
      photoUrl: null,
      photoSaintSlug: null,
      paroisse: null,
      bio: null,
      bioPublique: null,
      jobTitle: null,
      publicProfile: false,
      champsCustom: null,
      role: 'pretre',
      verifie: true,
      acceptedCguVersion: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      slug: null,
    }
    ;(getCurrentUser as Mock).mockResolvedValue(user)
    mockUpdate.mockResolvedValue({ ...user, publicProfile: true, slug: 'pere-jean' })

    const req = new NextRequest('http://localhost/api/profile/me', {
      method: 'PATCH',
      body: JSON.stringify({ publicProfile: true }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { publicProfile: boolean; slug?: string }
    expect(body.publicProfile).toBe(true)
  })

  it('rejects publicProfile toggle for non-staff with 403', async () => {
    const user = {
      id: 1,
      nom: 'Jean',
      email: 'jean@test.com',
      supabase_uid: 'uid-1',
      photoUrl: null,
      photoSaintSlug: null,
      paroisse: null,
      bio: null,
      bioPublique: null,
      jobTitle: null,
      publicProfile: false,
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
      body: JSON.stringify({ publicProfile: true }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(403)
  })

  it('sanitizes XSS in bioPublique', async () => {
    const user = {
      id: 1,
      nom: 'Père Jean',
      email: 'jean@test.com',
      supabase_uid: 'uid-1',
      photoUrl: null,
      photoSaintSlug: null,
      paroisse: null,
      bio: null,
      bioPublique: null,
      jobTitle: null,
      publicProfile: false,
      champsCustom: null,
      role: 'pretre',
      verifie: true,
      acceptedCguVersion: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    }
    ;(getCurrentUser as Mock).mockResolvedValue(user)
    mockUpdate.mockResolvedValue({ ...user, bioPublique: '<p>hello</p>' })

    const req = new NextRequest('http://localhost/api/profile/me', {
      method: 'PATCH',
      body: JSON.stringify({ bioPublique: '<script>alert(1)</script>hello' }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { bioPublique: string | null }
    expect(body.bioPublique).not.toContain('<script>')
    expect(body.bioPublique).toContain('hello')
  })
})
