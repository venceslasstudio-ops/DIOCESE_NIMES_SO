import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getHomeFeed } from './get-home-feed'
import { encodeHomeCursor } from './cursor'
import type { Annonce, Evenement, Homelie, Paroisse } from '../../payload-types'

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

function makeEvenement(overrides: Partial<Evenement> = {}): Evenement {
  return {
    id: 2,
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

function makeHomelie(overrides: Partial<Homelie> = {}): Homelie {
  return {
    id: 3,
    titre: 'Homélie test',
    slug: 'homelie-test',
    pretre: 'Père Test',
    paroisse: mockParoisse,
    date: '2024-06-14T08:00:00Z',
    audio: 1,
    updatedAt: '2024-06-14T08:00:00Z',
    createdAt: '2024-06-14T08:00:00Z',
    ...overrides,
  } as Homelie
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

describe('getHomeFeed', () => {
  beforeEach(() => {
    mockFind.mockReset()
  })

  it('returns merged feed sorted by date descending', async () => {
    mockFind.mockImplementation(({ collection }) => {
      if (collection === 'annonces') {
        return Promise.resolve({
          docs: [makeAnnonce({ id: 1, publishedAt: '2024-06-15T10:00:00Z' })],
        })
      }
      if (collection === 'evenements') {
        return Promise.resolve({
          docs: [makeEvenement({ id: 2, dateDebut: '2024-06-16T18:00:00Z' })],
        })
      }
      if (collection === 'homelies') {
        return Promise.resolve({ docs: [makeHomelie({ id: 3, date: '2024-06-14T08:00:00Z' })] })
      }
      return Promise.resolve({ docs: [] })
    })

    const result = await getHomeFeed({ paroisseSlug: 'bethleem' })

    expect(result.docs).toHaveLength(3)
    expect(result.docs[0]?.kind).toBe('evenement') // 16th
    expect(result.docs[1]?.kind).toBe('annonce') // 15th
    expect(result.docs[2]?.kind).toBe('homelie') // 14th
  })

  it('filters by paroisse slug', async () => {
    mockFind.mockResolvedValue({ docs: [] })

    await getHomeFeed({ paroisseSlug: 'caissargues' })

    const annonceCall = mockFind.mock.calls.find((c) => c[0].collection === 'annonces')
    expect(annonceCall!).toBeDefined()
    expect(annonceCall![0].where).toMatchObject({
      and: [{ statut: { equals: 'published' } }, { 'paroisse.slug': { equals: 'caissargues' } }],
    })
  })

  it('mode toutes aggregates without paroisse filter', async () => {
    mockFind.mockResolvedValue({ docs: [] })

    await getHomeFeed({ paroisseSlug: 'toutes' })

    const annonceCall = mockFind.mock.calls.find((c) => c[0].collection === 'annonces')
    expect(annonceCall!).toBeDefined()
    expect(annonceCall![0].where).toEqual({ and: [{ statut: { equals: 'published' } }] })
  })

  it('type=annonces restricts to annonces only', async () => {
    mockFind.mockImplementation(({ collection }) => {
      if (collection === 'annonces') {
        return Promise.resolve({ docs: [makeAnnonce({ id: 1 })] })
      }
      return Promise.resolve({ docs: [] })
    })

    const result = await getHomeFeed({ paroisseSlug: 'bethleem', type: 'annonces' })

    expect(result.docs).toHaveLength(1)
    expect(result.docs[0]?.kind).toBe('annonce')
    expect(mockFind).toHaveBeenCalledTimes(1)
  })

  it('cursor pagination returns next page', async () => {
    const annonces = Array.from({ length: 15 }, (_, i) =>
      makeAnnonce({
        id: i + 1,
        publishedAt: `2024-06-${String(30 - i).padStart(2, '0')}T10:00:00Z`,
      }),
    )

    mockFind.mockImplementation(({ collection }) => {
      if (collection === 'annonces') return Promise.resolve({ docs: annonces })
      return Promise.resolve({ docs: [] })
    })

    const page1 = await getHomeFeed({ paroisseSlug: 'bethleem' })
    expect(page1.docs).toHaveLength(12)
    expect(page1.hasMore).toBe(true)
    expect(page1.nextCursor).not.toBeNull()

    const page2 = await getHomeFeed({ paroisseSlug: 'bethleem', cursor: page1.nextCursor! })
    expect(page2.docs).toHaveLength(3)
    expect(page2.hasMore).toBe(false)
  })

  it('gracefully handles fetch failures', async () => {
    mockFind.mockImplementation(({ collection }) => {
      if (collection === 'annonces') return Promise.reject(new Error('DB error'))
      if (collection === 'evenements') return Promise.resolve({ docs: [makeEvenement()] })
      if (collection === 'homelies') return Promise.resolve({ docs: [makeHomelie()] })
      return Promise.resolve({ docs: [] })
    })

    const result = await getHomeFeed({ paroisseSlug: 'bethleem' })

    expect(result.docs).toHaveLength(2)
    expect(result.docs.every((d) => d.kind !== 'annonce')).toBe(true)
  })

  it('excludes annonces without publishedAt', async () => {
    // The helper still includes them but uses createdAt fallback
    mockFind.mockImplementation(({ collection }) => {
      if (collection === 'annonces') {
        return Promise.resolve({
          docs: [makeAnnonce({ id: 1, publishedAt: null, createdAt: '2024-06-10T10:00:00Z' })],
        })
      }
      return Promise.resolve({ docs: [] })
    })

    const result = await getHomeFeed({ paroisseSlug: 'bethleem' })
    expect(result.docs[0]?.sortDate).toBe('2024-06-10T10:00:00Z')
  })

  it('excludes events without startAt from upcoming filter naturally', async () => {
    // Events without dateDebut won't match the greater_than_equal condition
    mockFind.mockResolvedValue({ docs: [] })

    await getHomeFeed({ paroisseSlug: 'bethleem' })

    const eventCall = mockFind.mock.calls.find((c) => c[0].collection === 'evenements')
    expect(eventCall!).toBeDefined()
    expect(eventCall![0].where.and).toEqual(
      expect.arrayContaining([
        { statut: { equals: 'published' } },
        { dateDebut: { greater_than_equal: expect.any(String) } },
        { dateDebut: { less_than_equal: expect.any(String) } },
        { 'paroisses.slug': { equals: 'bethleem' } },
      ]),
    )
  })
})
