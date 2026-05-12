import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getUpcomingEvenementsByParoisse } from './get-upcoming-evenements'
import type { Evenement, Paroisse } from '../../payload-types'

const mockParoisse: Paroisse = {
  id: 1,
  nom: 'Bethléem',
  slug: 'bethleem',
  updatedAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
}

function makeEvenement(overrides: Partial<Evenement> = {}): Evenement {
  return {
    id: 1,
    titre: 'Événement test',
    slug: 'evenement-test',
    dateDebut: '2024-06-16T18:00:00Z',
    paroisses: [mockParoisse],
    categorie: 'messe',
    statut: 'published',
    updatedAt: '2024-06-15T10:00:00Z',
    createdAt: '2024-06-15T10:00:00Z',
    ...overrides,
  } as Evenement
}

const mockFind = vi.fn()

vi.mock('../payload/getPayloadHMR', () => ({
  getPayload: vi.fn(() =>
    Promise.resolve({
      find: mockFind,
    }),
  ),
}))

vi.mock('../logger', () => ({
  logger: {
    warn: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

describe('getUpcomingEvenementsByParoisse', () => {
  beforeEach(() => {
    mockFind.mockReset()
  })

  it('returns upcoming evenements sorted by dateDebut ascending', async () => {
    const events = [
      makeEvenement({ id: 1, dateDebut: '2024-06-16T18:00:00Z' }),
      makeEvenement({ id: 2, dateDebut: '2024-06-17T18:00:00Z' }),
      makeEvenement({ id: 3, dateDebut: '2024-06-18T18:00:00Z' }),
    ]
    mockFind.mockResolvedValue({ docs: events })

    const result = await getUpcomingEvenementsByParoisse({
      paroisseSlug: 'bethleem',
      limit: 6,
      days: 30,
    })

    expect(result).toHaveLength(3)
    expect(result[0]!.id).toBe(1)
    expect(result[1]!.id).toBe(2)
    expect(result[2]!.id).toBe(3)
  })

  it('respects the limit', async () => {
    const events = Array.from({ length: 10 }, (_, i) => makeEvenement({ id: i + 1 }))
    mockFind.mockResolvedValue({ docs: events.slice(0, 4) })

    const result = await getUpcomingEvenementsByParoisse({
      paroisseSlug: 'bethleem',
      limit: 4,
      days: 30,
    })

    expect(mockFind).toHaveBeenCalledWith(expect.objectContaining({ limit: 4 }))
    expect(result).toHaveLength(4)
  })

  it('filters by paroisse slug, published status, and date range', async () => {
    mockFind.mockResolvedValue({ docs: [] })

    await getUpcomingEvenementsByParoisse({ paroisseSlug: 'caissargues', days: 14 })

    expect(mockFind).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          and: [
            { statut: { equals: 'published' } },
            { dateDebut: { greater_than_equal: expect.any(String) } },
            { dateDebut: { less_than_equal: expect.any(String) } },
            { 'paroisses.slug': { equals: 'caissargues' } },
          ],
        },
      }),
    )
  })

  it('returns empty array on failure', async () => {
    mockFind.mockRejectedValue(new Error('DB error'))

    const result = await getUpcomingEvenementsByParoisse({ paroisseSlug: 'bethleem' })

    expect(result).toEqual([])
  })
})
