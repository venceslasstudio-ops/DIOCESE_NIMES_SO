/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mockSupabaseClient, mockSupabaseUser } from '@/tests/mocks/supabase'
import { mockPayload, mockPaginatedResult } from '@/tests/mocks/payload'

vi.mock('payload', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}))

import { getPayload } from 'payload'
import { createServerClient } from '@/lib/supabase/server'
import { getCurrentUser } from './getCurrentUser'

describe('getCurrentUser', () => {
  let supabase: ReturnType<typeof mockSupabaseClient>
  let payload: ReturnType<typeof mockPayload>

  beforeEach(() => {
    supabase = mockSupabaseClient()
    payload = mockPayload()

    vi.mocked(createServerClient).mockResolvedValue(supabase as never)

    vi.mocked(getPayload).mockResolvedValue(payload as never)
  })

  it('retourne null si aucune session Supabase', async () => {
    supabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
    const user = await getCurrentUser()
    expect(user).toBeNull()
  })

  it("retourne null si l'utilisateur Supabase n'a pas de compte Payload", async () => {
    const sbUser = mockSupabaseUser()
    supabase.auth.getUser.mockResolvedValue({ data: { user: sbUser }, error: null })
    ;(payload.find as any).mockResolvedValue(mockPaginatedResult([]))

    const user = await getCurrentUser()
    expect(user).toBeNull()
  })

  it("retourne l'utilisateur Payload si trouvé", async () => {
    const sbUser = mockSupabaseUser()
    const payloadUser = {
      id: 1,
      email: sbUser.email,
      role: 'contributeur',
      supabase_uid: sbUser.id,
    }
    supabase.auth.getUser.mockResolvedValue({ data: { user: sbUser }, error: null })
    ;(payload.find as any).mockResolvedValue(mockPaginatedResult([payloadUser]))

    const user = await getCurrentUser()
    expect(user).toMatchObject({ id: 1, email: sbUser.email })
  })

  it('retourne null si Supabase lève une exception', async () => {
    supabase.auth.getUser.mockRejectedValue(new Error('Network error'))
    const user = await getCurrentUser()
    expect(user).toBeNull()
  })

  it('recherche par supabase_uid dans la collection utilisateurs', async () => {
    const sbUser = mockSupabaseUser({ id: 'my-uid' })
    supabase.auth.getUser.mockResolvedValue({ data: { user: sbUser }, error: null })
    ;(payload.find as any).mockResolvedValue(mockPaginatedResult([]))

    await getCurrentUser()

    expect(payload.find as any).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        where: { supabase_uid: { equals: 'my-uid' } },
      }),
    )
  })
})
