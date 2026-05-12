import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    DATABASE_URL: 'postgres://test',
    PAYLOAD_SECRET: 'test-secret-32-chars-long-minimum',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    NODE_ENV: 'test',
  }),
}))

vi.mock('payload', async (importOriginal) => {
  const actual = await importOriginal<typeof import('payload')>()
  return {
    ...actual,
    getPayload: vi.fn(),
  }
})

import { isBlocked, invalidateBlockCache } from '@/lib/blocked/is-blocked'
import { getPayload } from 'payload'

describe('isBlocked', () => {
  let findMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    findMock = vi.fn()
    vi.mocked(getPayload).mockResolvedValue({ find: findMock } as unknown as Awaited<
      ReturnType<typeof getPayload>
    >)
    invalidateBlockCache(1, 2)
    invalidateBlockCache(2, 1)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('returns false for self-check', async () => {
    expect(await isBlocked(1, 1)).toBe(false)
    expect(findMock).not.toHaveBeenCalled()
  })

  it('returns true when A blocked B (direction A→B)', async () => {
    findMock.mockResolvedValue({ docs: [{ id: 1 }] })
    expect(await isBlocked(1, 2)).toBe(true)
    expect(findMock).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'blocked-users',
        where: {
          or: [
            { and: [{ user: { equals: 1 } }, { blocked: { equals: 2 } }] },
            { and: [{ user: { equals: 2 } }, { blocked: { equals: 1 } }] },
          ],
        },
      }),
    )
  })

  it('returns true when B blocked A (symmetry B→A)', async () => {
    findMock.mockResolvedValue({ docs: [{ id: 2 }] })
    expect(await isBlocked(1, 2)).toBe(true)
  })

  it('returns false when no block exists', async () => {
    findMock.mockResolvedValue({ docs: [] })
    expect(await isBlocked(1, 2)).toBe(false)
  })

  it('caches results and avoids duplicate DB calls', async () => {
    findMock.mockResolvedValue({ docs: [{ id: 1 }] })
    await isBlocked(1, 2)
    await isBlocked(1, 2)
    await isBlocked(2, 1)
    expect(findMock).toHaveBeenCalledTimes(1)
  })

  it('returns false on DB error', async () => {
    findMock.mockRejectedValue(new Error('DB down'))
    expect(await isBlocked(1, 2)).toBe(false)
  })

  it('invalidates cache correctly', async () => {
    findMock.mockResolvedValue({ docs: [{ id: 1 }] })
    await isBlocked(1, 2)
    invalidateBlockCache(1, 2)
    findMock.mockResolvedValue({ docs: [] })
    const result = await isBlocked(1, 2)
    expect(result).toBe(false)
    expect(findMock).toHaveBeenCalledTimes(2)
  })
})
