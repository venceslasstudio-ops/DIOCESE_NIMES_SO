import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

vi.mock('@/lib/search/index-queue', () => ({
  enqueueIndex: vi.fn(),
  clearAllIndexTimers: vi.fn(),
}))

import { searchIndexAfterChange } from '../../hooks/search/index-after-change'
import { enqueueIndex } from '../../lib/search/index-queue'

describe('search hook — unpublish/delete', () => {
  it('enqueue delete quand une annonce passe de published à draft', () => {
    searchIndexAfterChange({
      doc: { id: 42, titre: 'Test', statut: 'draft' },
      previousDoc: { id: 42, titre: 'Test', statut: 'published' },
      operation: 'update',
      collection: { slug: 'annonces' } as never,
      req: { user: { id: 1 } } as never,
    } as never)

    expect(enqueueIndex).toHaveBeenCalledWith({
      collection: 'annonces',
      docId: '42',
      action: 'delete',
    })
  })

  it('ne fait rien si le statut ne change pas (update publié → publié)', () => {
    vi.clearAllMocks()

    searchIndexAfterChange({
      doc: { id: 42, titre: 'Test', statut: 'published' },
      previousDoc: { id: 42, titre: 'Test', statut: 'published' },
      operation: 'update',
      collection: { slug: 'annonces' } as never,
      req: { user: { id: 1 } } as never,
    } as never)

    expect(enqueueIndex).toHaveBeenCalledWith({
      collection: 'annonces',
      docId: '42',
      action: 'upsert',
    })
  })
})
