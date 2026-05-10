/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { creerOuOuvrirConversation } from '@/app/actions/creer-ou-ouvrir-conversation'
import { createServerClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getPayload } from 'payload'
import { headers } from 'next/headers'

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

vi.mock('payload', () => ({
  getPayload: vi.fn(),
  buildConfig: vi.fn(),
}))

vi.mock('../../../payload.config', () => ({ default: {} }))

describe('creerOuOuvrirConversation', () => {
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
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        or: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        insert: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: { id: 'conv-new' }, error: null }),
      }),
    }

    vi.mocked(createServerClient).mockResolvedValue(mockSupabase as any)

    vi.mocked(getPayload).mockResolvedValue({
      findByID: vi.fn().mockResolvedValue({
        id: 'annonce-1',
        auteur: {
          id: 2,
          supabase_uid: 'supa-456',
          nom: 'Marie Dupont',
        },
      }),
    } as any)
  })

  it('devrait créer une conversation avec succès', async () => {
    const result = await creerOuOuvrirConversation({ petiteAnnonceId: 'annonce-1' })
    expect(result).toEqual({ success: true, conversationId: 'conv-new' })
  })

  it('devrait retourner une conversation existante (idempotence)', async () => {
    mockSupabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: { id: 'conv-existing' },
        error: null,
      }),
      insert: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: null }),
    })

    const result = await creerOuOuvrirConversation({ petiteAnnonceId: 'annonce-1' })
    expect(result).toEqual({ success: true, conversationId: 'conv-existing' })
  })

  it('devrait gérer la race condition UNIQUE constraint (code 23505)', async () => {
    const insertMock = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({
          data: null,
          error: { code: '23505', message: 'duplicate key' },
        }),
      }),
    })

    const sharedMaybeSingle = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: null }) // première recherche échoue
      .mockResolvedValueOnce({ data: { id: 'conv-race' }, error: null }) // fallback trouve

    const sharedObj = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      maybeSingle: sharedMaybeSingle,
      insert: insertMock,
      single: vi.fn().mockResolvedValue({ data: null, error: null }),
    }

    mockSupabase.from = vi.fn().mockReturnValue(sharedObj)

    const result = await creerOuOuvrirConversation({ petiteAnnonceId: 'annonce-1' })
    expect(result).toEqual({ success: true, conversationId: 'conv-race' })
  })

  it('devrait rejeter la self-conversation', async () => {
    vi.mocked(getPayload).mockResolvedValue({
      findByID: vi.fn().mockResolvedValue({
        id: 'annonce-1',
        auteur: {
          id: 1,
          supabase_uid: 'supa-123', // même que current user
          nom: 'Jean Test',
        },
      }),
    } as any)

    const result = await creerOuOuvrirConversation({ petiteAnnonceId: 'annonce-1' })
    expect(result).toEqual({
      success: false,
      error: 'Impossible de vous envoyer un message à vous-même.',
    })
  })

  it('devrait rejeter si non authentifié', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const result = await creerOuOuvrirConversation({ petiteAnnonceId: 'annonce-1' })
    expect(result).toEqual({ success: false, error: 'Vous devez être connecté.' })
  })

  it('devrait rejeter si non vérifié', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur',
      email: 'test@example.com',
      supabase_uid: 'supa-123',
    } as any)

    const result = await creerOuOuvrirConversation({ petiteAnnonceId: 'annonce-1' })
    expect(result).toEqual({
      success: false,
      error: 'Votre compte doit être vérifié pour contacter un paroissien.',
    })
  })

  it('devrait bloquer au rate limit (6e conversation)', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 300,
      remaining: 0,
    })
    const result = await creerOuOuvrirConversation({ petiteAnnonceId: 'annonce-1' })
    expect(result).toEqual({
      success: false,
      error: 'Trop de conversations créées. Réessayez dans une heure.',
    })
  })

  it('devrait rejeter si petite annonce introuvable', async () => {
    vi.mocked(getPayload).mockResolvedValue({
      findByID: vi.fn().mockRejectedValue(new Error('not found')),
    } as any)

    const result = await creerOuOuvrirConversation({ petiteAnnonceId: 'annonce-999' })
    expect(result).toEqual({ success: false, error: 'Petite annonce introuvable.' })
  })
})
