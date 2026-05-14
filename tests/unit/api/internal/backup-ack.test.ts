/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const mockCreate = vi.fn()
const mockFind = vi.fn()
const mockCaptureMessage = vi.fn()

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    BACKUP_ACK_TOKEN: 'test-backup-ack-token-32chars-long',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  })),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(async () => ({ create: mockCreate, find: mockFind })),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

vi.mock('@sentry/nextjs', () => ({
  captureMessage: mockCaptureMessage,
}))

const { POST } = await import('@/app/api/_internal/backup/ack/route')

function makePostRequest(body: unknown, token?: string) {
  return new NextRequest('http://localhost/api/_internal/backup/ack', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })
}

describe('POST /api/_internal/backup/ack', () => {
  beforeEach(() => {
    mockCreate.mockReset()
    mockCreate.mockResolvedValue({ id: 1 })
    mockFind.mockReset()
    mockFind.mockResolvedValue({ docs: [] })
    mockCaptureMessage.mockClear()
  })

  it('rejects missing token', async () => {
    const req = makePostRequest({ job: 'postgres', status: 'completed' })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('rejects invalid token', async () => {
    const req = makePostRequest({ job: 'postgres', status: 'completed' }, 'bad-token')
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('accepts valid token and writes AuditLog', async () => {
    const req = makePostRequest(
      { job: 'postgres', status: 'completed', durationMs: 120000, size: 15_000_000 },
      'test-backup-ack-token-32chars-long',
    )
    const res = await POST(req)
    expect(res.status).toBe(200)
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'audit-logs',
        data: expect.objectContaining({
          action: 'backup.postgres.completed',
          targetType: 'backup',
          targetId: 'postgres',
        }),
        overrideAccess: true,
      }),
    )
  })

  it('accepts failed status with error', async () => {
    const req = makePostRequest(
      { job: 'storage', status: 'failed', error: 'Upload timeout' },
      'test-backup-ack-token-32chars-long',
    )
    const res = await POST(req)
    expect(res.status).toBe(200)
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'backup.storage.failed',
          payloadDiff: expect.objectContaining({ error: 'Upload timeout' }),
        }),
        overrideAccess: true,
      }),
    )
  })

  it('handles invalid JSON gracefully', async () => {
    const req = new NextRequest('http://localhost/api/_internal/backup/ack', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test-backup-ack-token-32chars-long',
        'Content-Type': 'application/json',
      },
      body: 'not-json',
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('triggers Sentry alert on 2 consecutive failures', async () => {
    mockFind.mockResolvedValue({ docs: [{ id: 1 }, { id: 2 }] })
    const req = makePostRequest(
      { job: 'postgres', status: 'failed', error: 'disk full' },
      'test-backup-ack-token-32chars-long',
    )
    const res = await POST(req)
    expect(res.status).toBe(200)
    expect(mockCaptureMessage).toHaveBeenCalledWith(
      'Backup postgres failed 2× consecutive',
      expect.objectContaining({ level: 'error' }),
    )
  })

  it('does not trigger Sentry alert on single failure', async () => {
    mockFind.mockResolvedValue({ docs: [{ id: 1 }] })
    mockCaptureMessage.mockClear()
    const req = makePostRequest(
      { job: 'postgres', status: 'failed', error: 'timeout' },
      'test-backup-ack-token-32chars-long',
    )
    const res = await POST(req)
    expect(res.status).toBe(200)
    expect(mockCaptureMessage).not.toHaveBeenCalled()
  })

  it('does not trigger Sentry on success', async () => {
    mockCaptureMessage.mockClear()
    const req = makePostRequest(
      { job: 'postgres', status: 'completed' },
      'test-backup-ack-token-32chars-long',
    )
    const res = await POST(req)
    expect(res.status).toBe(200)
    expect(mockCaptureMessage).not.toHaveBeenCalled()
  })
})
