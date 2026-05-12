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
import { getAnnoncesByAuthor } from '@/lib/equipe/get-annonces-by-author'

const mockFind = vi.fn()

;(getPayload as any).mockResolvedValue({ find: mockFind })

describe('getAnnoncesByAuthor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns top 3 published annonces for an author', async () => {
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 1,
          titre: 'Annonce A',
          slug: 'annonce-a',
          publishedAt: '2024-06-01T10:00:00.000Z',
          statut: 'published',
          paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' },
        },
        {
          id: 2,
          titre: 'Annonce B',
          slug: 'annonce-b',
          publishedAt: '2024-05-25T10:00:00.000Z',
          statut: 'published',
          paroisse: { id: 2, slug: 'saint-pierre', nom: 'Saint-Pierre' },
        },
      ],
    })

    const result = await getAnnoncesByAuthor(1)
    expect(result).toHaveLength(2)
    expect(result[0]!.titre).toBe('Annonce A')
    expect(mockFind).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'annonces',
        limit: 3,
        sort: '-publishedAt',
        where: {
          and: [{ auteur: { equals: 1 } }, { statut: { equals: 'published' } }],
        },
      }),
    )
  })

  it('returns empty array when none found', async () => {
    mockFind.mockResolvedValue({ docs: [] })
    const result = await getAnnoncesByAuthor(999)
    expect(result).toEqual([])
  })
})
