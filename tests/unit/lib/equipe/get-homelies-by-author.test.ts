import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({ NEXT_PUBLIC_SITE_URL: undefined })),
}))
vi.mock('../../../../payload.config', () => ({ default: {} }))

vi.mock('payload', () => ({
  getPayload: vi.fn(() =>
    Promise.resolve({
      find: vi.fn(),
    }),
  ),
}))

import { getPayload } from 'payload'
import { getHomeliesByAuthor } from '@/lib/equipe/get-homelies-by-author'

const mockFind = vi.fn()

;(getPayload as any).mockResolvedValue({ find: mockFind })

describe('getHomeliesByAuthor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns top 3 recent published homelies for a priest', async () => {
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 1,
          titre: 'Homélie A',
          slug: 'homelie-a',
          date: '2024-06-01',
          paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' },
        },
        {
          id: 2,
          titre: 'Homélie B',
          slug: 'homelie-b',
          date: '2024-05-25',
          paroisse: { id: 2, slug: 'saint-pierre', nom: 'Saint-Pierre' },
        },
      ],
    })

    const result = await getHomeliesByAuthor('Père Jean')
    expect(result).toHaveLength(2)
    expect(result[0]!.titre).toBe('Homélie A')
    expect(mockFind).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'homelies',
        limit: 3,
        sort: '-date',
      }),
    )
  })

  it('returns empty array when none found', async () => {
    mockFind.mockResolvedValue({ docs: [] })
    const result = await getHomeliesByAuthor('Inconnu')
    expect(result).toEqual([])
  })
})
