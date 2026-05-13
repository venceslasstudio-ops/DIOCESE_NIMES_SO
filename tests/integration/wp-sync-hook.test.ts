import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { wpSyncAfterChange } from '../../hooks/wp-sync/after-change-document'
import type { CollectionAfterChangeHook } from 'payload'

vi.mock('../../lib/wp-sync/sync-document', () => ({
  syncDocumentToWp: vi.fn().mockResolvedValue({ status: 'success', wpPostId: '99' }),
}))

const mockSyncDocumentToWp = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ status: 'success', wpPostId: '99' }),
)

vi.mock('../../lib/wp-sync/sync-document', () => ({
  syncDocumentToWp: mockSyncDocumentToWp,
}))

describe('wpSyncAfterChange hook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('déclenche syncDocumentToWp quand le doc est published', async () => {
    const hook = wpSyncAfterChange as CollectionAfterChangeHook
    const doc = { id: '1', statut: 'published', titre: 'Test' }
    const req = { payload: { id: 'system' } } as unknown as Parameters<typeof hook>[0]['req']
    const collection = { slug: 'annonces' } as unknown as Parameters<typeof hook>[0]['collection']

    hook({ doc, operation: 'create', req, collection } as Parameters<typeof hook>[0])

    // Attendre le setImmediate
    await new Promise((resolve) => setImmediate(resolve))
    await vi.advanceTimersByTimeAsync(10)

    expect(mockSyncDocumentToWp).toHaveBeenCalledOnce()
    expect(mockSyncDocumentToWp).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'annonces',
        docId: '1',
        action: 'create',
        reason: 'hook-after-change',
      }),
    )
  })

  it("ne déclenche pas sync si le doc n'est pas published", async () => {
    const hook = wpSyncAfterChange as CollectionAfterChangeHook
    const doc = { id: '1', statut: 'draft', titre: 'Test' }
    const req = { payload: { id: 'system' } } as unknown as Parameters<typeof hook>[0]['req']
    const collection = { slug: 'annonces' } as unknown as Parameters<typeof hook>[0]['collection']

    hook({ doc, operation: 'create', req, collection } as Parameters<typeof hook>[0])

    await new Promise((resolve) => setImmediate(resolve))
    await vi.advanceTimersByTimeAsync(10)

    expect(mockSyncDocumentToWp).not.toHaveBeenCalled()
  })
})
