/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { traiterSignalement } from '@/app/actions/traiter-signalement'
import { createServerClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { logger } from '@/lib/logger'

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}))

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    child: vi.fn(() => ({ info: vi.fn(), warn: vi.fn() })),
  },
}))

describe('traiterSignalement', () => {
  let mockSupabase: {
    from: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    vi.restoreAllMocks()

    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'moderateur',
      email: 'mod@example.com',
      supabase_uid: 'supa-mod',
    } as any)

    mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        const base = {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          update: vi.fn().mockReturnThis(),
        }
        if (table === 'messages') {
          return {
            ...base,
            update: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({ data: null, error: null }),
            }),
          }
        }
        return base
      }),
    }

    vi.mocked(createServerClient).mockResolvedValue(mockSupabase as any)
  })

  it('devrait supprimer un message (soft delete)', async () => {
    const result = await traiterSignalement({
      action: 'supprimer',
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({ success: true })
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        op: 'moderation.traitement',
        action: 'supprimer',
        messageId: '550e8400-e29b-41d4-a716-446655440001',
        moderateurHash: 'supa-mod'.slice(0, 8),
      }),
    )
  })

  it('devrait ignorer un signalement', async () => {
    const result = await traiterSignalement({
      action: 'ignorer',
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({ success: true })
  })

  it('devrait rejeter si non authentifié', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const result = await traiterSignalement({
      action: 'supprimer',
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({ success: false, error: 'Non authentifié.' })
  })

  it('devrait rejeter si non-modérateur', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur-verifie',
      email: 'user@example.com',
      supabase_uid: 'supa-user',
    } as any)
    const result = await traiterSignalement({
      action: 'supprimer',
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({ success: false, error: 'Accès non autorisé.' })
  })

  it('devrait rejeter une action invalide (Zod)', async () => {
    const result = await traiterSignalement({
      action: 'invalid',
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({ success: false, error: 'Données invalides.' })
  })

  it('devrait accepter les rôles pretre et super-admin', async () => {
    for (const role of ['pretre', 'super-admin']) {
      vi.mocked(getCurrentUser).mockResolvedValue({
        id: 1,
        role,
        email: 'mod@example.com',
        supabase_uid: 'supa-mod',
      } as any)

      const result = await traiterSignalement({
        action: 'ignorer',
        messageId: '550e8400-e29b-41d4-a716-446655440001',
      })
      expect(result).toEqual({ success: true })
    }
  })
})
