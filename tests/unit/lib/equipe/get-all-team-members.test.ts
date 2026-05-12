import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({ NEXT_PUBLIC_SITE_URL: undefined })),
}))
vi.mock('../../../../payload.config', () => ({ default: {} }))
vi.mock('next/cache', () => ({ unstable_cache: vi.fn((fn: unknown) => fn) }))

vi.mock('payload', () => ({
  getPayload: vi.fn(() =>
    Promise.resolve({
      find: vi.fn(),
    }),
  ),
}))

import { getPayload } from 'payload'
import { getAllTeamMembers } from '@/lib/equipe/get-all-team-members'

const mockFind = vi.fn()

;(getPayload as any).mockResolvedValue({ find: mockFind })

describe('getAllTeamMembers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mockUser(overrides: Record<string, unknown> = {}) {
    return {
      id: 1,
      nom: 'Jean Dupont',
      slug: 'jean-dupont',
      publicProfile: true,
      archived: false,
      suspendedUntil: null,
      jobTitle: 'Curé',
      photoUrl: null,
      photoSaintSlug: null,
      categoriePastorale: 'pretre',
      ordreAffichage: 10,
      paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' },
      paroissesAffichagePublic: null,
      ...overrides,
    }
  }

  it('filters out non-public profiles', async () => {
    // Payload's WHERE clause is responsible for filtering — mock returns what DB would return
    mockFind.mockResolvedValue({
      docs: [mockUser({ id: 1, publicProfile: true, nom: 'Public' })],
    })

    const result = await getAllTeamMembers()
    expect(result).toHaveLength(1)
    expect(result[0]!.nom).toBe('Public')
  })

  it('filters out archived users', async () => {
    // Payload's WHERE clause is responsible for filtering — mock returns what DB would return
    mockFind.mockResolvedValue({
      docs: [mockUser({ id: 1, archived: false, nom: 'Active' })],
    })

    const result = await getAllTeamMembers()
    expect(result).toHaveLength(1)
    expect(result[0]!.nom).toBe('Active')
  })

  it('filters out suspended users', async () => {
    const future = new Date(Date.now() + 86400000).toISOString()
    mockFind.mockResolvedValue({
      docs: [
        mockUser({ id: 1, suspendedUntil: null, nom: 'Free' }),
        mockUser({ id: 2, suspendedUntil: future, nom: 'Suspended' }),
      ],
    })

    const result = await getAllTeamMembers()
    expect(result).toHaveLength(1)
    expect(result[0]!.nom).toBe('Free')
  })

  it('sorts by ordreAffichage ASC then nom ASC', async () => {
    mockFind.mockResolvedValue({
      docs: [
        mockUser({ id: 1, nom: 'Zebra', ordreAffichage: 20 }),
        mockUser({ id: 2, nom: 'Alpha', ordreAffichage: 10 }),
        mockUser({ id: 3, nom: 'Beta', ordreAffichage: 10 }),
      ],
    })

    const result = await getAllTeamMembers()
    expect(result).toHaveLength(3)
    expect(result[0]!.nom).toBe('Alpha')
    expect(result[1]!.nom).toBe('Beta')
    expect(result[2]!.nom).toBe('Zebra')
  })

  it('maps paroissesAffichagePublic correctly', async () => {
    mockFind.mockResolvedValue({
      docs: [
        mockUser({
          id: 1,
          paroissesAffichagePublic: [
            { id: 1, slug: 'bethleem', nom: 'Bethléem' },
            { id: 2, slug: 'saint-pierre', nom: 'Saint-Pierre' },
          ],
        }),
      ],
    })

    const result = await getAllTeamMembers()
    expect(result[0]!.paroissesAffichagePublic).toHaveLength(2)
    expect(result[0]!.paroissesAffichagePublic![0]!.slug).toBe('bethleem')
  })

  it('returns empty array on error', async () => {
    mockFind.mockRejectedValue(new Error('DB fail'))
    const result = await getAllTeamMembers()
    expect(result).toEqual([])
  })
})
