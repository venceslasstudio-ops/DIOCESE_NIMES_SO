import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GET } from '../../app/api/cron/wp-sync-retry/route'
import type { NextRequest } from 'next/server'

const mockSyncDocumentToWp = vi.hoisted(() => vi.fn())
const mockFind = vi.hoisted(() => vi.fn())

vi.mock('../../lib/wp-sync/sync-document', () => ({
  syncDocumentToWp: mockSyncDocumentToWp,
}))

vi.mock('../../lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}))

vi.mock('payload', () => ({
  getPayload: vi.fn().mockResolvedValue({
    find: mockFind,
  }),
}))

vi.mock('@/payload.config', () => ({ default: {} }))

function makeCronRequest(token: string): NextRequest {
  return {
    url: `http://localhost/api/cron/wp-sync-retry?token=${token}`,
  } as unknown as NextRequest
}

beforeEach(() => {
  vi.clearAllMocks()
  process.env.CRON_INTERNAL_TOKEN = 'test-cron-token'
})

describe('GET /api/cron/wp-sync-retry', () => {
  it('retourne 401 si le token est invalide', async () => {
    const req = makeCronRequest('bad-token')
    const res = await GET(req)
    expect(res.status).toBe(401)
  })

  it('ne retry pas si backoff non écoulé', async () => {
    const now = new Date()
    const lastAttempt = new Date(now.getTime() - 1000) // il y a 1 seconde seulement
    mockFind
      .mockResolvedValueOnce({
        docs: [
          {
            id: '1',
            wpSynced: {
              status: 'failed',
              attemptCount: 1,
              lastAttemptAt: lastAttempt.toISOString(),
            },
          },
        ],
      })
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: [] })

    const req = makeCronRequest('test-cron-token')
    const res = await GET(req)
    const json = (await res.json()) as { synced: number; skipped: number; failed: number }

    expect(res.status).toBe(200)
    expect(json.skipped).toBe(1)
    expect(mockSyncDocumentToWp).not.toHaveBeenCalled()
  })

  it('retry si backoff écoulé et appelle syncDocumentToWp', async () => {
    const now = new Date()
    const lastAttempt = new Date(now.getTime() - 10 * 60 * 1000) // il y a 10 minutes
    mockFind
      .mockResolvedValueOnce({
        docs: [
          {
            id: '1',
            wpSynced: {
              status: 'failed',
              attemptCount: 1,
              lastAttemptAt: lastAttempt.toISOString(),
            },
          },
        ],
      })
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: [] })
    mockSyncDocumentToWp.mockResolvedValue({ status: 'success', wpPostId: '99' })

    const req = makeCronRequest('test-cron-token')
    const res = await GET(req)
    const json = (await res.json()) as { synced: number; skipped: number; failed: number }

    expect(res.status).toBe(200)
    expect(json.synced).toBe(1)
    expect(mockSyncDocumentToWp).toHaveBeenCalledOnce()
    expect(mockSyncDocumentToWp).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'annonces',
        docId: '1',
        action: 'update',
        reason: 'retry-cron',
      }),
    )
  })
})
