// @vitest-environment node
// Route d'upload binaire (sharp, file-type, File.arrayBuffer) : le runtime node
// fournit un File avec un arrayBuffer() fonctionnel — jsdom ne l'implémente pas,
// ce qui faisait échouer les cas 415/200 (catch → 400 "Données invalides").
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

const mockUpload = vi.fn()
const mockGetPublicUrl = vi.fn(() => ({
  data: {
    publicUrl: 'http://localhost:54321/storage/v1/object/public/medias/users/1/avatar-123.webp',
  },
}))

vi.mock('@/lib/supabase/server', () => ({
  createAdminClient: vi.fn(() => ({
    storage: {
      from: vi.fn(() => ({
        upload: mockUpload,
        getPublicUrl: mockGetPublicUrl,
      })),
    },
  })),
}))

import { POST } from '@/app/api/profile/photo/route'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { NextRequest } from 'next/server'

vi.mock('@/lib/auth/getCurrentUser')
vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(() => Promise.resolve({ allowed: true, retryAfterSeconds: 0 })),
}))
vi.mock('sharp', () => ({
  default: vi.fn(() => ({
    resize: vi.fn().mockReturnThis(),
    webp: vi.fn().mockReturnThis(),
    toBuffer: vi.fn().mockResolvedValue(Buffer.from('webp')),
    metadata: vi.fn().mockResolvedValue({ width: 800, height: 800 }),
  })),
}))
vi.mock('file-type', () => ({
  fileTypeFromBuffer: vi.fn((buffer: Buffer) => {
    const hex = buffer.toString('hex', 0, 4)
    if (hex === 'ffd8ff') return Promise.resolve({ mime: 'image/jpeg' })
    return Promise.resolve(undefined)
  }),
}))

describe('POST /api/profile/photo', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when not authenticated', async () => {
    ;(getCurrentUser as Mock).mockResolvedValue(null)
    const form = new FormData()
    form.set('file', new Blob(['img'], { type: 'image/jpeg' }))
    const req = new NextRequest('http://localhost/api/profile/photo', {
      method: 'POST',
      body: form,
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('returns 400 when no file', async () => {
    ;(getCurrentUser as Mock).mockResolvedValue({ id: 1, supabase_uid: 'uid-1' })
    const req = new NextRequest('http://localhost/api/profile/photo', { method: 'POST' })
    const emptyForm = new FormData()
    vi.spyOn(req, 'formData').mockResolvedValue(emptyForm)
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('returns 415 for wrong mime type', async () => {
    ;(getCurrentUser as Mock).mockResolvedValue({ id: 1, supabase_uid: 'uid-1' })
    const req = new NextRequest('http://localhost/api/profile/photo', { method: 'POST' })
    const form = new FormData()
    form.set('file', new File(['text'], 'photo.txt', { type: 'text/plain' }))
    vi.spyOn(req, 'formData').mockResolvedValue(form)
    const res = await POST(req)
    expect(res.status).toBe(415)
    const body = (await res.json()) as { error: string }
    expect(body.error).toContain('Type')
  })

  it('returns 200 with public URL on success', async () => {
    ;(getCurrentUser as Mock).mockResolvedValue({ id: 1, supabase_uid: 'uid-1', photoUrl: null })
    mockUpload.mockResolvedValue({ error: null })

    const req = new NextRequest('http://localhost/api/profile/photo', { method: 'POST' })
    const form = new FormData()
    const file = new File([Buffer.from([0xff, 0xd8, 0xff])], 'photo.jpg', { type: 'image/jpeg' })
    form.set('file', file)
    vi.spyOn(req, 'formData').mockResolvedValue(form)
    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { url: string }
    expect(body.url).toContain('avatar')
  })
})
