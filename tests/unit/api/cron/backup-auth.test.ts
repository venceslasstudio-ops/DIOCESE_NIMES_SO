/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const mockCreate = vi.fn()
const mockListUsers = vi.fn()
const mockUpload = vi.fn()
const mockList = vi.fn()
const mockRemove = vi.fn()

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    SUPABASE_URL: 'http://localhost:54321',
    SUPABASE_SECRET_KEY: 'test-service-key',
    GPG_PUBLIC_KEY:
      '-----BEGIN PGP PUBLIC KEY BLOCK-----\ntest\n-----END PGP PUBLIC KEY BLOCK-----',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    CRON_INTERNAL_TOKEN: 'test-cron-token',
  })),
}))

vi.mock('@/lib/push/cron-auth', () => ({
  verifyCronToken: vi.fn((header: string | null) => header === 'Bearer test-cron-token'),
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: { admin: { listUsers: mockListUsers } },
    storage: {
      from: vi.fn(() => ({
        upload: mockUpload,
        list: mockList,
        remove: mockRemove,
      })),
    },
  })),
}))

vi.mock('@/lib/backup/auth-dump', () => ({
  dumpAuthUsers: vi.fn(async () => [
    { id: 'u1', email: 'a@example.com', created_at: '2026-01-01', updated_at: '2026-01-01' },
    { id: 'u2', email: 'b@example.com', created_at: '2026-02-01', updated_at: '2026-02-01' },
  ]),
}))

vi.mock('@/lib/backup/gpg', () => ({
  encryptWithPublicKey: vi.fn(async (_key: string, data: Uint8Array) => data),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(async () => ({ create: mockCreate })),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const { POST } = await import('@/app/api/cron/backup-auth/route')

describe('POST /api/cron/backup-auth', () => {
  beforeEach(() => {
    mockListUsers.mockReset()
    mockUpload.mockReset()
    mockCreate.mockReset()
    mockList.mockReset()
    mockRemove.mockReset()

    mockListUsers.mockResolvedValue({
      data: {
        users: [
          { id: 'u1', email: 'a@example.com', created_at: '2026-01-01', updated_at: '2026-01-01' },
          { id: 'u2', email: 'b@example.com', created_at: '2026-02-01', updated_at: '2026-02-01' },
        ],
      },
      error: null,
    })

    mockUpload.mockResolvedValue({ error: null })
    mockCreate.mockResolvedValue({ id: 1 })
    mockList.mockResolvedValue({ data: [], error: null })
    mockRemove.mockResolvedValue({ data: [], error: null })
  })

  it('rejects missing auth token', async () => {
    const req = new NextRequest('http://localhost/api/cron/backup-auth', { method: 'POST' })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('skips when GPG_PUBLIC_KEY is missing', async () => {
    const envMock = (await import('@/lib/env')) as unknown as { getEnv: ReturnType<typeof vi.fn> }
    envMock.getEnv.mockReturnValue({
      SUPABASE_URL: 'http://localhost:54321',
      SUPABASE_SECRET_KEY: 'test',
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
      CRON_INTERNAL_TOKEN: 'test-cron-token',
    })

    const req = new NextRequest('http://localhost/api/cron/backup-auth', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-cron-token' },
    })
    const res = await POST(req)
    const json = (await res.json()) as { action: string }
    expect(json.action).toBe('skipped')
  })

  it('completes backup and returns success', async () => {
    const req = new NextRequest('http://localhost/api/cron/backup-auth', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-cron-token' },
    })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { ok: boolean }
    expect(json.ok).toBe(true)
  })
})
