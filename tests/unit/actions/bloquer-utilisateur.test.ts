/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { bloquerUtilisateur } from '@/app/actions/bloquer-utilisateur'
import { debloquerUtilisateur } from '@/app/actions/debloquer-utilisateur'
import { createServerClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { headers } from 'next/headers'
import { logger } from '@/lib/logger'

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}))

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    child: vi.fn(() => ({ info: vi.fn(), warn: vi.fn() })),
  },
}))

vi.mock('next/headers', () => ({
  headers: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`redirect:${url}`)
  }),
}))

describe('bloquerUtilisateur', () => {
  let mockSupabase: {
    from: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    vi.restoreAllMocks()

    vi.mocked(headers).mockResolvedValue({
      get: vi.fn().mockReturnValue('127.0.0.1'),
    } as any)

    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur-verifie',
      email: 'test@example.com',
      supabase_uid: 'supa-123',
    } as any)

    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 4,
    })

    mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        const base = {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          or: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          insert: vi.fn().mockReturnThis(),
          update: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: null, error: null }),
        }
        if (table === 'conversations') {
          return {
            ...base,
            maybeSingle: vi.fn().mockResolvedValue({
              data: {
                id: 'conv-1',
                participant_1_id: 'supa-123',
                participant_2_id: 'supa-456',
                blocked_by: null,
              },
              error: null,
            }),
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

  it('devrait bloquer avec succès', async () => {
    await expect(
      bloquerUtilisateur({ conversationId: '550e8400-e29b-41d4-a716-446655440000' }),
    ).rejects.toThrow('redirect:/messagerie?blocked=1')

    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({
        op: 'moderation.blocage',
        conversationId: 'conv-1',
        blockerHash: 'supa-123'.slice(0, 8),
      }),
    )
  })

  it('devrait rejeter si non authentifié', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const result = await bloquerUtilisateur({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result).toEqual({ success: false, error: 'Vous devez être connecté.' })
  })

  it('devrait rejeter si conversation introuvable', async () => {
    mockSupabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    })
    const result = await bloquerUtilisateur({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result).toEqual({ success: false, error: 'Conversation introuvable.' })
  })

  it('devrait rejeter si conversation déjà bloquée', async () => {
    mockSupabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: {
          id: 'conv-1',
          participant_1_id: 'supa-123',
          participant_2_id: 'supa-456',
          blocked_by: 'supa-789',
        },
        error: null,
      }),
    })
    const result = await bloquerUtilisateur({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result).toEqual({ success: false, error: 'Cette conversation est déjà bloquée.' })
  })

  it('devrait rejeter le auto-blocage', async () => {
    mockSupabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: {
          id: 'conv-1',
          participant_1_id: 'supa-123',
          participant_2_id: 'supa-123',
          blocked_by: null,
        },
        error: null,
      }),
    })
    const result = await bloquerUtilisateur({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result).toEqual({ success: false, error: 'Impossible de vous bloquer vous-même.' })
  })

  it('devrait bloquer au rate limit (6e blocage)', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 300,
      remaining: 0,
    })
    const result = await bloquerUtilisateur({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result).toEqual({
      success: false,
      error: 'Trop de blocages. Réessayez demain.',
    })
  })
})

describe('debloquerUtilisateur', () => {
  let mockSupabase: {
    from: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    vi.restoreAllMocks()

    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur-verifie',
      email: 'test@example.com',
      supabase_uid: 'supa-123',
    } as any)

    mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        const base = {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          or: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          update: vi.fn().mockReturnThis(),
        }
        if (table === 'conversations') {
          return {
            ...base,
            maybeSingle: vi.fn().mockResolvedValue({
              data: {
                id: 'conv-1',
                blocked_by: 'supa-123',
              },
              error: null,
            }),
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

  it('devrait débloquer avec succès', async () => {
    const result = await debloquerUtilisateur({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result).toEqual({ success: true })
  })

  it('devrait rejeter si non authentifié', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const result = await debloquerUtilisateur({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result).toEqual({ success: false, error: 'Vous devez être connecté.' })
  })

  it('devrait rejeter si conversation introuvable', async () => {
    mockSupabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    })
    const result = await debloquerUtilisateur({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result).toEqual({ success: false, error: 'Conversation introuvable.' })
  })

  it("devrait rejeter si l'utilisateur n'est pas celui qui a bloqué", async () => {
    mockSupabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: {
          id: 'conv-1',
          blocked_by: 'supa-456',
        },
        error: null,
      }),
    })
    const result = await debloquerUtilisateur({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result).toEqual({
      success: false,
      error: 'Seul celui qui a bloqué peut débloquer.',
    })
  })
})
