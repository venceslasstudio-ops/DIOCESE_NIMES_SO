import { describe, it, expect, vi, beforeEach } from 'vitest'
import { syncDocumentToWp } from '../../../../lib/wp-sync/sync-document'
import type { Payload } from 'payload'

const mockFindGlobal = vi.fn()
const mockFindByID = vi.fn()
const mockUpdate = vi.fn()
const mockCreate = vi.fn()

vi.mock('../../../../lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_SITE_URL: 'https://site.fr' }),
}))

vi.mock('../../../../lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

vi.mock('../../../../lib/wp-sync/get-provider', () => ({
  getWpSyncProvider: vi.fn(() => ({
    create: vi
      .fn()
      .mockResolvedValue({ wpPostId: '99', wpUrl: 'https://wp.example.com/99', httpStatus: 201 }),
    update: vi
      .fn()
      .mockResolvedValue({ wpPostId: '99', wpUrl: 'https://wp.example.com/99', httpStatus: 200 }),
    delete: vi.fn().mockResolvedValue(undefined),
    healthCheck: vi.fn().mockResolvedValue({ ok: true, latencyMs: 50 }),
  })),
}))

function makePayload(docOverrides: Record<string, unknown> = {}): Payload {
  return {
    findGlobal: mockFindGlobal,
    findByID: mockFindByID,
    update: mockUpdate,
    create: mockCreate,
  } as unknown as Payload
}

beforeEach(() => {
  vi.clearAllMocks()
  mockFindGlobal.mockResolvedValue({ wpSyncEnabled: true, wpAuthMode: 'application-password' })
})

describe('syncDocumentToWp', () => {
  it('skipped si wpSyncEnabled est false', async () => {
    mockFindGlobal.mockResolvedValue({ wpSyncEnabled: false })
    mockFindByID.mockResolvedValue({ id: '1', statut: 'published', wpSynced: {} })

    const result = await syncDocumentToWp({
      collection: 'annonces',
      docId: '1',
      action: 'update',
      payload: makePayload(),
      reason: 'hook-after-change',
    })

    expect(result.status).toBe('skipped')
  })

  it("skipped si le doc n'est pas published", async () => {
    mockFindByID.mockResolvedValue({ id: '1', statut: 'draft', wpSynced: {} })

    const result = await syncDocumentToWp({
      collection: 'annonces',
      docId: '1',
      action: 'update',
      payload: makePayload(),
      reason: 'hook-after-change',
    })

    expect(result.status).toBe('skipped')
  })

  it('success si published et create', async () => {
    mockFindByID.mockResolvedValue({
      id: '1',
      statut: 'published',
      titre: 'Test',
      contenu: {
        root: { children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Hello' }] }] },
      },
      slug: 'test',
      paroisse: { slug: 'bethleem' },
      wpSynced: {},
    })
    mockUpdate.mockResolvedValue({})
    mockCreate.mockResolvedValue({ id: 1 })

    const result = await syncDocumentToWp({
      collection: 'annonces',
      docId: '1',
      action: 'create',
      payload: makePayload(),
      reason: 'hook-after-change',
    })

    expect(result.status).toBe('success')
    expect(result.wpPostId).toBe('99')
    expect(mockUpdate).toHaveBeenCalled()
  })

  it('skipped si status disabled', async () => {
    mockFindByID.mockResolvedValue({
      id: '1',
      statut: 'published',
      wpSynced: { status: 'disabled' },
    })

    const result = await syncDocumentToWp({
      collection: 'annonces',
      docId: '1',
      action: 'update',
      payload: makePayload(),
      reason: 'hook-after-change',
    })

    expect(result.status).toBe('skipped')
  })

  it('skipped si echo-loop récent', async () => {
    mockFindByID.mockResolvedValue({
      id: '1',
      statut: 'published',
      wpSynced: { status: 'synced', syncedAt: new Date().toISOString() },
    })

    const result = await syncDocumentToWp({
      collection: 'annonces',
      docId: '1',
      action: 'update',
      payload: makePayload(),
      reason: 'hook-after-change',
    })

    expect(result.status).toBe('skipped')
    expect(result.error).toContain('echo')
  })

  it('failure si provider échoue', async () => {
    const { getWpSyncProvider } = await import('../../../../lib/wp-sync/get-provider')
    vi.mocked(getWpSyncProvider).mockReturnValueOnce({
      create: vi.fn().mockRejectedValue(new Error('WP create failed: HTTP 500')),
      update: vi.fn().mockRejectedValue(new Error('WP update failed: HTTP 500')),
      delete: vi.fn().mockResolvedValue(undefined),
      healthCheck: vi.fn().mockResolvedValue({ ok: true, latencyMs: 50 }),
    })

    mockFindByID.mockResolvedValue({
      id: '1',
      statut: 'published',
      titre: 'Test',
      contenu: {
        root: { children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Hello' }] }] },
      },
      slug: 'test',
      paroisse: { slug: 'bethleem' },
      wpSynced: {},
    })
    mockUpdate.mockResolvedValue({})

    const result = await syncDocumentToWp({
      collection: 'annonces',
      docId: '1',
      action: 'create',
      payload: makePayload(),
      reason: 'hook-after-change',
    })

    expect(result.status).toBe('failure')
  })

  it('reset attemptCount quand resetAttempts est true', async () => {
    mockFindByID.mockResolvedValue({
      id: '1',
      statut: 'published',
      titre: 'Test',
      contenu: {
        root: { children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Hello' }] }] },
      },
      slug: 'test',
      paroisse: { slug: 'bethleem' },
      wpSynced: { attemptCount: 3, status: 'failed' },
    })
    mockUpdate.mockResolvedValue({})
    mockCreate.mockResolvedValue({ id: 1 })

    const result = await syncDocumentToWp({
      collection: 'annonces',
      docId: '1',
      action: 'update',
      payload: makePayload(),
      reason: 'manual',
      resetAttempts: true,
    })

    expect(result.status).toBe('success')
    const updateCall = mockUpdate.mock.calls[0]?.[0] as
      | { data: { wpSynced: { attemptCount: number } } }
      | undefined
    expect(updateCall?.data.wpSynced.attemptCount).toBe(1) // reset à 0 puis +1
  })
})
