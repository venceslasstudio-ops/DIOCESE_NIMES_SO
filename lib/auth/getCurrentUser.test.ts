import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mockPayload, mockPaginatedResult } from '@/tests/mocks/payload'

vi.mock('payload', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(),
  clerkClient: vi.fn(),
}))

import { getPayload } from 'payload'
import { auth, clerkClient } from '@clerk/nextjs/server'
import { getCurrentUser } from './getCurrentUser'

describe('getCurrentUser', () => {
  let payload: ReturnType<typeof mockPayload>

  beforeEach(() => {
    payload = mockPayload()
    vi.mocked(getPayload).mockResolvedValue(payload as never)
    // clerkClient : utilisé seulement si le user Payload n'existe pas encore.
    vi.mocked(clerkClient).mockResolvedValue({
      users: {
        getUser: vi.fn().mockResolvedValue({
          primaryEmailAddress: { emailAddress: 'nouveau@nimes-sud.fr' },
          emailAddresses: [{ emailAddress: 'nouveau@nimes-sud.fr' }],
          firstName: 'Nouveau',
          lastName: 'Paroissien',
        }),
      },
    } as never)
  })

  it('retourne null si aucune session Clerk', async () => {
    vi.mocked(auth).mockResolvedValue({ userId: null } as never)
    expect(await getCurrentUser()).toBeNull()
  })

  it('crée et retourne le compte Payload au 1er login si absent', async () => {
    vi.mocked(auth).mockResolvedValue({ userId: 'clerk-123' } as never)
    ;(payload.find as any).mockResolvedValue(mockPaginatedResult([]))
    ;(payload.create as any).mockResolvedValue({
      id: 9,
      email: 'nouveau@nimes-sud.fr',
      role: 'utilisateur',
      supabase_uid: 'clerk-123',
    })

    const user = await getCurrentUser()
    expect(payload.create as any).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        data: expect.objectContaining({ supabase_uid: 'clerk-123', role: 'utilisateur' }),
      }),
    )
    expect(user).toMatchObject({ id: 9, supabase_uid: 'clerk-123' })
  })

  it("retourne l'utilisateur Payload si trouvé", async () => {
    const payloadUser = {
      id: 1,
      email: 'jean@nimes-sud.fr',
      role: 'contributeur',
      supabase_uid: 'clerk-123',
    }
    vi.mocked(auth).mockResolvedValue({ userId: 'clerk-123' } as never)
    ;(payload.find as any).mockResolvedValue(mockPaginatedResult([payloadUser]))

    const user = await getCurrentUser()
    expect(user).toMatchObject({ id: 1, email: 'jean@nimes-sud.fr' })
  })

  it('retourne null si Clerk lève une exception', async () => {
    vi.mocked(auth).mockRejectedValue(new Error('Network error'))
    expect(await getCurrentUser()).toBeNull()
  })

  it('recherche par supabase_uid (= ID Clerk) dans la collection utilisateurs', async () => {
    vi.mocked(auth).mockResolvedValue({ userId: 'my-uid' } as never)
    ;(payload.find as any).mockResolvedValue(
      mockPaginatedResult([{ id: 1, supabase_uid: 'my-uid' }]),
    )

    await getCurrentUser()

    expect(payload.find as any).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        where: { supabase_uid: { equals: 'my-uid' } },
      }),
    )
  })
})
