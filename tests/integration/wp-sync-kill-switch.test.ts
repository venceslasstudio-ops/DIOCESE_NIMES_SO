import { describe, it, expect, vi } from 'vitest'
import { syncDocumentToWp } from '../../lib/wp-sync/sync-document'
import type { Payload } from 'payload'

const mockFindGlobal = vi.fn().mockResolvedValue({ wpSyncEnabled: false })
const mockFindByID = vi.fn().mockResolvedValue({ id: '1', statut: 'published', wpSynced: {} })
const mockUpdate = vi.fn().mockResolvedValue({})
const mockCreate = vi.fn().mockResolvedValue({ id: 1 })

vi.mock('../../lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_SITE_URL: 'https://site.fr' }),
}))

vi.mock('../../lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

vi.mock('../../lib/wp-sync/get-provider', () => ({
  getWpSyncProvider: vi.fn(() => ({
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    healthCheck: vi.fn(),
  })),
}))

function makePayload(): Payload {
  return {
    findGlobal: mockFindGlobal,
    findByID: mockFindByID,
    update: mockUpdate,
    create: mockCreate,
  } as unknown as Payload
}

describe('wp-sync kill switch', () => {
  it('skipped sans appeler le provider quand wpSyncEnabled est false', async () => {
    const { getWpSyncProvider } = await import('../../lib/wp-sync/get-provider')
    const providerSpy = vi.mocked(getWpSyncProvider)

    const result = await syncDocumentToWp({
      collection: 'annonces',
      docId: '1',
      action: 'create',
      payload: makePayload(),
      reason: 'hook-after-change',
    })

    expect(result.status).toBe('skipped')
    expect(providerSpy).toHaveBeenCalledWith(false, 'application-password')
  })
})
