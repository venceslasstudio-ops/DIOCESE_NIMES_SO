import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    DATABASE_URL: 'postgresql://test:test@localhost/test',
    PAYLOAD_SECRET: 'test-secret-32-chars-minimum-ok!',
  })),
}))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('next/cache', () => ({ unstable_cache: vi.fn((fn: unknown) => fn) }))

const mockFind = vi.fn()

vi.mock('payload', () => ({
  getPayload: vi.fn(() =>
    Promise.resolve({
      find: mockFind,
    }),
  ),
  buildConfig: vi.fn((config: unknown) => config),
}))

import { getBySlug, getAllPublicSlugs } from '@/lib/equipe/get-by-slug'

describe('getBySlug', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 200-like user for a public priest profile', async () => {
    mockFind.mockResolvedValue({
      docs: [
        {
          id: 1,
          nom: 'Père Jean Dupont',
          slug: 'pere-jean-dupont',
          publicProfile: true,
          role: 'pretre',
          jobTitle: 'Curé de Bethléem',
          paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' },
          archived: false,
          suspendedUntil: null,
        },
      ],
    })

    const user = await getBySlug('pere-jean-dupont')
    expect(user).not.toBeNull()
    expect(user!.nom).toBe('Père Jean Dupont')
  })

  it('returns null for unknown slug', async () => {
    mockFind.mockResolvedValue({ docs: [] })
    const user = await getBySlug('inexistant')
    expect(user).toBeNull()
  })

  it('returns null when publicProfile is false', async () => {
    // Payload's WHERE clause filters publicProfile — mock returns what DB would return (empty)
    mockFind.mockResolvedValue({ docs: [] })
    const user = await getBySlug('jean-secret')
    expect(user).toBeNull()
  })
})

describe('getAllPublicSlugs', () => {
  it('returns slugs of all public profiles', async () => {
    mockFind.mockResolvedValue({
      docs: [
        { id: 1, slug: 'pere-jean' },
        { id: 2, slug: 'diacre-pierre' },
      ],
    })

    const slugs = await getAllPublicSlugs()
    expect(slugs).toEqual(['pere-jean', 'diacre-pierre'])
  })
})
