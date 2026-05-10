/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { envoyerMessage } from '@/app/actions/envoyer-message'
import { createServerClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getBadwordList } from '@/lib/moderation/get-badword-list'
import { checkBadwords } from '@/lib/moderation/badword-filter'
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

vi.mock('@/lib/moderation/get-badword-list', () => ({
  getBadwordList: vi.fn(),
}))

vi.mock('@/lib/moderation/badword-filter', () => ({
  checkBadwords: vi.fn(),
}))

vi.mock('@/lib/push/send-push', () => ({
  sendPush: vi.fn().mockResolvedValue(undefined),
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

describe('envoyerMessage', () => {
  let mockSupabase: {
    from: ReturnType<typeof vi.fn>
    rpc: ReturnType<typeof vi.fn>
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
      remaining: 59,
    })

    vi.mocked(getBadwordList).mockResolvedValue(['badword'])
    vi.mocked(checkBadwords).mockReturnValue({ hasBadword: false, matches: [] })

    mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        const base = {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          or: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          insert: vi.fn().mockReturnThis(),
          update: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({
            data: { id: 'msg-1', created_at: new Date().toISOString() },
            error: null,
          }),
        }
        if (table === 'messages') {
          return {
            ...base,
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'msg-1', created_at: new Date().toISOString() },
                  error: null,
                }),
              }),
            }),
          }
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
      rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
    }

    vi.mocked(createServerClient).mockResolvedValue(mockSupabase as any)

    vi.mocked(getPayload).mockResolvedValue({
      find: vi.fn().mockResolvedValue({ docs: [] }),
    } as any)
  })

  it('devrait rejeter un contenu vide (Zod)', async () => {
    const result = await envoyerMessage({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
      content: '',
    })
    expect(result).toEqual({ success: false, error: 'Données invalides.' })
  })

  it('devrait rejeter un contenu > 2000 caractères (Zod)', async () => {
    const longContent = 'a'.repeat(2001)
    const result = await envoyerMessage({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
      content: longContent,
    })
    expect(result).toEqual({ success: false, error: 'Données invalides.' })
  })

  it('devrait rejeter si non authentifié', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const result = await envoyerMessage({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
      content: 'Hello',
    })
    expect(result).toEqual({ success: false, error: 'Vous devez être connecté.' })
  })

  it('devrait rejeter si non vérifié', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 1,
      role: 'utilisateur',
      email: 'test@example.com',
      supabase_uid: 'supa-123',
    } as any)
    const result = await envoyerMessage({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
      content: 'Hello',
    })
    expect(result).toEqual({
      success: false,
      error: 'Votre compte doit être vérifié pour envoyer des messages.',
    })
  })

  it('devrait rejeter si non participant (conversation introuvable)', async () => {
    mockSupabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    })
    const result = await envoyerMessage({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
      content: 'Hello',
    })
    expect(result).toEqual({
      success: false,
      error: 'Conversation introuvable ou accès non autorisé.',
    })
  })

  it('devrait rejeter si conversation bloquée', async () => {
    mockSupabase.from = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: {
          id: 'conv-1',
          participant_1_id: 'supa-123',
          participant_2_id: 'supa-456',
          blocked_by: 'supa-456',
        },
        error: null,
      }),
    })
    const result = await envoyerMessage({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
      content: 'Hello',
    })
    expect(result).toEqual({ success: false, error: 'Cette conversation est bloquée.' })
  })

  it('devrait rejeter si badwords détectés', async () => {
    vi.mocked(checkBadwords).mockReturnValue({ hasBadword: true, matches: ['badword'] })
    const result = await envoyerMessage({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
      content: 'This contains a badword',
    })
    expect(result).toEqual({
      success: false,
      error: 'Votre message contient des termes non autorisés.',
    })
  })

  it('devrait bloquer au rate limit (61e message)', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 300,
      remaining: 0,
    })
    const result = await envoyerMessage({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
      content: 'Hello',
    })
    expect(result).toEqual({
      success: false,
      error: 'Trop de messages envoyés. Réessayez dans une heure.',
    })
  })

  it('devrait envoyer un message avec succès', async () => {
    const insertMock = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({
          data: { id: 'msg-1', created_at: new Date().toISOString() },
          error: null,
        }),
      }),
    })

    const updateMock = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({ data: null, error: null }),
    })

    mockSupabase.from = vi.fn().mockImplementation((table: string) => {
      if (table === 'conversations') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          or: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              id: 'conv-1',
              participant_1_id: 'supa-123',
              participant_2_id: 'supa-456',
              blocked_by: null,
            },
            error: null,
          }),
          update: updateMock,
        }
      }
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        or: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        insert: insertMock,
      }
    })

    const result = await envoyerMessage({
      conversationId: '550e8400-e29b-41d4-a716-446655440000',
      content: 'Hello world',
    })
    expect(result).toEqual({ success: true })
  })
})
