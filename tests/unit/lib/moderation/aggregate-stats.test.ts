import { describe, it, expect, vi } from 'vitest'
import { getModerationStats } from '@/lib/moderation/aggregate-stats'

const mockPayload = {
  count: vi.fn(),
} as unknown as import('payload').Payload

describe('getModerationStats', () => {
  it('returns pending and resolved today counts', async () => {
    mockPayload.count = vi
      .fn()
      .mockResolvedValueOnce({ totalDocs: 5 })
      .mockResolvedValueOnce({ totalDocs: 3 })

    const stats = await getModerationStats(mockPayload)
    expect(stats.pending).toBe(5)
    expect(stats.resolvedToday).toBe(3)
    expect(stats.medianTimeMinutes).toBe(0)
  })

  it('handles zero counts', async () => {
    mockPayload.count = vi.fn().mockResolvedValue({ totalDocs: 0 })

    const stats = await getModerationStats(mockPayload)
    expect(stats.pending).toBe(0)
    expect(stats.resolvedToday).toBe(0)
  })
})
