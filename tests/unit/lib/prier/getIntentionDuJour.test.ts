import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fetchRandomIntention } from '../../../../lib/prier/getIntentionDuJour'
import { getPayload } from 'payload'

vi.mock('../../../../lib/logger', () => ({
  logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(),
  buildConfig: vi.fn(),
}))

vi.mock('../../../../payload.config', () => ({
  default: {},
}))

describe('fetchRandomIntention', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should return a random intention when intentions exist', async () => {
    const mockCount = vi.fn().mockResolvedValue({ totalDocs: 2 })
    const mockFind = vi.fn().mockResolvedValue({
      docs: [{ texte: 'Intention 2', anonyme: true, prenom: null }],
    })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument
    vi.mocked(getPayload).mockResolvedValue({ count: mockCount, find: mockFind } as any)

    vi.spyOn(Math, 'random').mockReturnValue(0.99)

    const result = await fetchRandomIntention()

    expect(mockCount).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'intentions-priere' }),
    )
    expect(mockFind).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'intentions-priere', limit: 1, page: 2 }),
    )

    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    expect(mockCount.mock.calls[0]![0] as unknown).toMatchObject({
      where: {
        and: [
          { statut: { equals: 'approved' } },
          { createdAt: { greater_than: expect.any(String) as unknown } },
        ],
      },
    })

    expect(result).toEqual({ texte: 'Intention 2', anonyme: true, prenom: null, fallback: false })

    vi.restoreAllMocks()
  })

  it('should return the fallback intention when no intentions exist', async () => {
    const mockCount = vi.fn().mockResolvedValue({ totalDocs: 0 })
    const mockFind = vi.fn()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument
    vi.mocked(getPayload).mockResolvedValue({ count: mockCount, find: mockFind } as any)

    const result = await fetchRandomIntention()

    expect(mockFind).not.toHaveBeenCalled()
    expect(result.fallback).toBe(true)
    expect(result.texte).toContain('Prions pour notre communauté')
    expect(result.anonyme).toBe(true)
    expect(result.prenom).toBeNull()
  })

  it('should return the fallback intention when an error occurs', async () => {
    vi.mocked(getPayload).mockRejectedValue(new Error('DB connection failed'))

    const result = await fetchRandomIntention()

    expect(result.fallback).toBe(true)
    expect(result.texte).toContain('Prions pour notre communauté')
    expect(result.anonyme).toBe(true)
    expect(result.prenom).toBeNull()
  })
})
