import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getEapForParoisse } from './get-eap-for-paroisse'
import type { Utilisateur } from '../../payload-types'

function makePretre(overrides: Partial<Utilisateur> = {}): Utilisateur {
  return {
    id: 1,
    supabase_uid: 'uid-1',
    email: 'pretre@test.com',
    nom: 'Père Test',
    role: 'pretre',
    paroisse: 1,
    updatedAt: '2024-01-01T00:00:00Z',
    createdAt: '2024-01-01T00:00:00Z',
    ...overrides,
  } as Utilisateur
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

describe('getEapForParoisse', () => {
  beforeEach(() => {
    mockFind.mockReset()
  })

  it('returns prêtres and contributeurs for the given paroisse', async () => {
    const membres = [
      makePretre({ id: 1, nom: 'Père Jean' }),
      makePretre({ id: 2, nom: 'Père Paul', role: 'contributeur' }),
    ]
    mockFind.mockResolvedValue({ docs: membres })

    const result = await getEapForParoisse({ paroisseId: 1, limit: 3 })

    expect(result).toHaveLength(2)
    expect(mockFind).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          and: [
            { role: { in: ['pretre', 'contributeur'] } },
            {
              or: [{ paroisse: { equals: 1 } }, { paroissesContrib: { contains: 1 } }],
            },
          ],
        },
        limit: 3,
      }),
    )
  })

  it('returns empty array on failure', async () => {
    mockFind.mockRejectedValue(new Error('DB error'))

    const result = await getEapForParoisse({ paroisseId: 1 })

    expect(result).toEqual([])
  })

  it('defaults limit to 3', async () => {
    mockFind.mockResolvedValue({ docs: [] })

    await getEapForParoisse({ paroisseId: 1 })

    expect(mockFind).toHaveBeenCalledWith(expect.objectContaining({ limit: 3 }))
  })
})
