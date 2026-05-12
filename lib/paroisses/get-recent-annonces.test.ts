import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getRecentAnnoncesByParoisse } from './get-recent-annonces'
import type { Annonce, Paroisse } from '../../payload-types'

const mockParoisse: Paroisse = {
  id: 1,
  nom: 'Bethléem',
  slug: 'bethleem',
  updatedAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
}

function makeAnnonce(overrides: Partial<Annonce> = {}): Annonce {
  return {
    id: 1,
    titre: 'Annonce test',
    slug: 'annonce-test',
    contenu: {
      root: { type: 'root', children: [], direction: 'ltr', format: '', indent: 0, version: 1 },
    },
    paroisse: mockParoisse,
    categorie: 'annonce',
    statut: 'published',
    publishedAt: '2024-06-15T10:00:00Z',
    updatedAt: '2024-06-15T10:00:00Z',
    createdAt: '2024-06-15T10:00:00Z',
    ...overrides,
  } as Annonce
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

describe('getRecentAnnoncesByParoisse', () => {
  beforeEach(() => {
    mockFind.mockReset()
  })

  it('returns recent annonces sorted by publishedAt descending', async () => {
    const annonces = [
      makeAnnonce({ id: 1, publishedAt: '2024-06-15T10:00:00Z' }),
      makeAnnonce({ id: 2, publishedAt: '2024-06-14T10:00:00Z' }),
      makeAnnonce({ id: 3, publishedAt: '2024-06-13T10:00:00Z' }),
    ]
    mockFind.mockResolvedValue({ docs: annonces })

    const result = await getRecentAnnoncesByParoisse({ paroisseSlug: 'bethleem', limit: 6 })

    expect(result).toHaveLength(3)
    expect(result[0]!.id).toBe(1)
    expect(result[1]!.id).toBe(2)
    expect(result[2]!.id).toBe(3)
  })

  it('respects the limit', async () => {
    const annonces = Array.from({ length: 10 }, (_, i) => makeAnnonce({ id: i + 1 }))
    mockFind.mockResolvedValue({ docs: annonces })

    const result = await getRecentAnnoncesByParoisse({ paroisseSlug: 'bethleem', limit: 3 })

    expect(mockFind).toHaveBeenCalledWith(expect.objectContaining({ limit: 3 }))
    expect(result).toHaveLength(10) // unstable_cache wrapper returns raw docs
  })

  it('filters by paroisse slug and published status', async () => {
    mockFind.mockResolvedValue({ docs: [] })

    await getRecentAnnoncesByParoisse({ paroisseSlug: 'caissargues' })

    expect(mockFind).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          and: [
            { statut: { equals: 'published' } },
            { 'paroisse.slug': { equals: 'caissargues' } },
          ],
        },
      }),
    )
  })

  it('excludes drafts', async () => {
    mockFind.mockResolvedValue({ docs: [] })

    await getRecentAnnoncesByParoisse({ paroisseSlug: 'bethleem' })

    const call = mockFind.mock.calls[0]![0]
    expect(call.where).toMatchObject({
      and: [{ statut: { equals: 'published' } }, { 'paroisse.slug': { equals: 'bethleem' } }],
    })
  })

  it('returns empty array on failure', async () => {
    mockFind.mockRejectedValue(new Error('DB error'))

    const result = await getRecentAnnoncesByParoisse({ paroisseSlug: 'bethleem' })

    expect(result).toEqual([])
  })
})
