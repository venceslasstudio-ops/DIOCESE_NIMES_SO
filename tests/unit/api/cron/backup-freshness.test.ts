/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const mockFind = vi.fn()
const mockCreate = vi.fn()
const mockCaptureMessage = vi.fn()

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    SUPABASE_URL: 'http://localhost:54321',
    SUPABASE_SECRET_KEY: 'test-service-key',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    CRON_INTERNAL_TOKEN: 'test-cron-token',
  })),
}))

vi.mock('@/lib/push/cron-auth', () => ({
  verifyCronToken: vi.fn((header: string | null) => header === 'Bearer test-cron-token'),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(async () => ({ find: mockFind, create: mockCreate })),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

vi.mock('@sentry/nextjs', () => ({
  captureMessage: mockCaptureMessage,
}))

const { POST } = await import('@/app/api/cron/backup-freshness/route')

describe('POST /api/cron/backup-freshness', () => {
  beforeEach(() => {
    mockFind.mockReset()
    mockCreate.mockReset()
    mockCaptureMessage.mockClear()
  })

  it('rejects missing auth token', async () => {
    const req = new NextRequest('http://localhost/api/cron/backup-freshness', { method: 'POST' })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('alerts when backup is missing', async () => {
    mockFind.mockResolvedValue({ docs: [] })
    const req = new NextRequest('http://localhost/api/cron/backup-freshness', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-cron-token' },
    })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { missing: string[] }
    expect(json.missing.length).toBeGreaterThan(0)
    expect(mockCaptureMessage).toHaveBeenCalled()
  })

  it('returns ok when backups are fresh', async () => {
    const recent = new Date().toISOString()
    mockFind.mockResolvedValue({ docs: [{ createdAt: recent }] })
    const req = new NextRequest('http://localhost/api/cron/backup-freshness', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-cron-token' },
    })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { ok: boolean }
    expect(json.ok).toBe(true)
    expect(mockCaptureMessage).not.toHaveBeenCalled()
  })
})
