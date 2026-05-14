/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const mockCreate = vi.fn()
const mockUpload = vi.fn()
const mockList = vi.fn()
const mockRemove = vi.fn()
const mockDownload = vi.fn()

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
    storage: {
      from: vi.fn((bucket: string) => {
        if (bucket === 'backups') {
          return { upload: mockUpload, list: mockList, remove: mockRemove }
        }
        return { list: mockList, download: mockDownload }
      }),
    },
  })),
}))

vi.mock('@/lib/supabase/server', () => ({
  createAdminClient: vi.fn(() => ({
    storage: {
      from: vi.fn(() => ({
        list: mockList,
        download: mockDownload,
      })),
    },
  })),
}))

vi.mock('@/lib/backup/gpg', () => ({
  encryptWithPublicKey: vi.fn(async (_key: string, data: Uint8Array) => data),
}))

vi.mock('@/lib/backup/storage-archive', () => ({
  listStorageObjects: vi.fn(async (_bucket: string) => [
    { name: 'test.jpg', bucket: _bucket, size: 1024, updatedAt: '2026-05-01' },
  ]),
  downloadStorageObject: vi.fn(async () => new Uint8Array([1, 2, 3])),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(async () => ({ create: mockCreate })),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const { POST } = await import('@/app/api/cron/backup-storage/route')

describe('POST /api/cron/backup-storage', () => {
  beforeEach(() => {
    mockUpload.mockReset()
    mockList.mockReset()
    mockRemove.mockReset()
    mockDownload.mockReset()
    mockCreate.mockReset()

    mockUpload.mockResolvedValue({ error: null })
    mockList.mockResolvedValue({ data: [], error: null })
    mockRemove.mockResolvedValue({ data: [], error: null })
    mockCreate.mockResolvedValue({ id: 1 })
  })

  it('rejects missing auth token', async () => {
    const req = new NextRequest('http://localhost/api/cron/backup-storage', { method: 'POST' })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('completes backup and writes audit log', async () => {
    const req = new NextRequest('http://localhost/api/cron/backup-storage', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-cron-token' },
    })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { ok: boolean }
    expect(json.ok).toBe(true)
    expect(mockUpload).toHaveBeenCalled()
  })
})
