import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  enqueueFeuilleRegeneration,
  clearAllFeuilleTimers,
  getQueueSize,
} from '@/lib/feuille-paroissiale/enqueue-regeneration'

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
}))

vi.mock('@/lib/feuille-paroissiale/regenerate', () => ({
  regenerateFeuille: vi.fn(async () => ({
    skipped: false,
    version: 1,
    storageKey: 'feuilles/bethleem/2024-W02.pdf',
    contentHash: 'abc',
    byteSize: 123,
    durationMs: 200,
  })),
}))

describe('enqueue-regeneration', () => {
  beforeEach(() => {
    clearAllFeuilleTimers()
  })

  afterEach(() => {
    clearAllFeuilleTimers()
    vi.clearAllMocks()
  })

  it('queues a regeneration request', () => {
    enqueueFeuilleRegeneration({
      paroisseSlug: 'bethleem',
      weekStart: new Date('2024-01-08T00:00:00Z'),
      source: 'annonce',
      triggerDocId: 'doc-1',
    })
    expect(getQueueSize()).toBe(1)
  })

  it('coalesces duplicate keys without resetting timer', () => {
    const weekStart = new Date('2024-01-08T00:00:00Z')
    enqueueFeuilleRegeneration({
      paroisseSlug: 'bethleem',
      weekStart,
      source: 'annonce',
      triggerDocId: 'doc-1',
    })
    enqueueFeuilleRegeneration({
      paroisseSlug: 'bethleem',
      weekStart,
      source: 'evenement',
      triggerDocId: 'doc-2',
    })
    expect(getQueueSize()).toBe(1)
  })

  it('allows different parishes in parallel', () => {
    const weekStart = new Date('2024-01-08T00:00:00Z')
    enqueueFeuilleRegeneration({
      paroisseSlug: 'bethleem',
      weekStart,
      source: 'annonce',
    })
    enqueueFeuilleRegeneration({
      paroisseSlug: 'saint-pierre',
      weekStart,
      source: 'annonce',
    })
    expect(getQueueSize()).toBe(2)
  })

  it('allows different weeks for same parish', () => {
    enqueueFeuilleRegeneration({
      paroisseSlug: 'bethleem',
      weekStart: new Date('2024-01-08T00:00:00Z'),
      source: 'annonce',
    })
    enqueueFeuilleRegeneration({
      paroisseSlug: 'bethleem',
      weekStart: new Date('2024-01-15T00:00:00Z'),
      source: 'annonce',
    })
    expect(getQueueSize()).toBe(2)
  })
})
