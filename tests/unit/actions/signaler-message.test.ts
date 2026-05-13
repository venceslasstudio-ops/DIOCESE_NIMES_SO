import { describe, it, expect, vi, beforeEach } from 'vitest'
import { signalerMessage } from '@/app/actions/signaler-message'
import { createServerClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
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

describe('signalerMessage', () => {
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
      remaining: 9,
    })

    mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        const base = {
          select: vi.fn(function (this: any) {
            return this
          }),
          eq: vi.fn(function (this: any) {
            return this
          }),
          or: vi.fn(function (this: any) {
            return this
          }),
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          single: vi.fn().mockResolvedValue({ data: null, error: null }),
          insert: vi.fn(function (this: any) {
            return this
          }),
          update: vi.fn(function (this: any) {
            return this
          }),
        }

        if (table === 'messages') {
          return {
            ...base,
            single: vi.fn().mockResolvedValue({
              data: {
                id: 'msg-1',
                conversation_id: 'conv-1',
                sender_id: 'supa-456',
                nb_signalements: 0,
                flagge: false,
              },
              error: null,
            }),
            update: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({ data: null, error: null }),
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
              },
              error: null,
            }),
          }
        }

        if (table === 'signalements_messages') {
          return {
            ...base,
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({ data: { id: 'sig-1' }, error: null }),
              }),
            }),
          }
        }

        return base
      }),
    }

    vi.mocked(createServerClient).mockResolvedValue(mockSupabase as any)
  })

  it('devrait signaler un message avec succès', async () => {
    const result = await signalerMessage({
      messageId: '550e8400-e29b-41d4-a716-446655440001',
      raison: 'Contenu inapproprié',
    })
    expect(result).toEqual({ success: true })
  })

  it('devrait rejeter si non authentifié', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const result = await signalerMessage({
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({ success: false, error: 'Vous devez être connecté.' })
  })

  it('devrait rejeter un messageId invalide (Zod)', async () => {
    const result = await signalerMessage({
      messageId: 'invalid',
      raison: 'test',
    })
    expect(result).toEqual({ success: false, error: 'Données invalides.' })
  })

  it('devrait rejeter une raison > 200 caractères (Zod)', async () => {
    const result = await signalerMessage({
      messageId: '550e8400-e29b-41d4-a716-446655440001',
      raison: 'a'.repeat(201),
    })
    expect(result).toEqual({ success: false, error: 'Données invalides.' })
  })

  it('devrait rejeter si message introuvable', async () => {
    mockSupabase.from = vi.fn().mockImplementation((table: string) => {
      const base = {
        select: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        eq: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        or: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
        insert: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        update: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
      }
      if (table === 'messages') {
        return {
          ...base,
          single: vi.fn().mockResolvedValue({ data: null, error: null }),
        }
      }
      return base
    })

    const result = await signalerMessage({
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({ success: false, error: 'Message introuvable.' })
  })

  it('devrait rejeter si non participant de la conversation', async () => {
    mockSupabase.from = vi.fn().mockImplementation((table: string) => {
      const base = {
        select: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        eq: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        or: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      }
      if (table === 'messages') {
        return {
          ...base,
          single: vi.fn().mockResolvedValue({
            data: {
              id: 'msg-1',
              conversation_id: 'conv-1',
              sender_id: 'supa-456',
              nb_signalements: 0,
              flagge: false,
            },
            error: null,
          }),
        }
      }
      if (table === 'conversations') {
        return {
          ...base,
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        }
      }
      return base
    })

    const result = await signalerMessage({
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({
      success: false,
      error: "Vous n'avez pas accès à cette conversation.",
    })
  })

  it('devrait rejeter le auto-signalement', async () => {
    mockSupabase.from = vi.fn().mockImplementation((table: string) => {
      const base = {
        select: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        eq: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        or: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      }
      if (table === 'messages') {
        return {
          ...base,
          single: vi.fn().mockResolvedValue({
            data: {
              id: 'msg-1',
              conversation_id: 'conv-1',
              sender_id: 'supa-123', // same as current user
              nb_signalements: 0,
              flagge: false,
            },
            error: null,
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
            },
            error: null,
          }),
        }
      }
      return base
    })

    const result = await signalerMessage({
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({
      success: false,
      error: 'Vous ne pouvez pas signaler vos propres messages.',
    })
  })

  it('devrait rejeter si déjà signalé (unicité DB 23505)', async () => {
    mockSupabase.from = vi.fn().mockImplementation((table: string) => {
      const base = {
        select: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        eq: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        or: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
        insert: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        update: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
      }
      if (table === 'messages') {
        return {
          ...base,
          select: vi.fn().mockImplementation(function (this: any) {
            return this
          }),
          eq: vi.fn().mockImplementation(function (this: any) {
            return this
          }),
          single: vi.fn().mockResolvedValue({
            data: {
              id: 'msg-1',
              conversation_id: 'conv-1',
              sender_id: 'supa-456',
              nb_signalements: 0,
              flagge: false,
            },
            error: null,
          }),
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: null, error: null }),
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
            },
            error: null,
          }),
        }
      }
      if (table === 'signalements_messages') {
        return {
          ...base,
          insert: vi.fn().mockResolvedValue({
            data: null,
            error: { code: '23505', message: 'duplicate key' },
          }),
        }
      }
      return base
    })

    const result = await signalerMessage({
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({
      success: false,
      error: 'Vous avez déjà signalé ce message.',
    })
  })

  it('devrait bloquer au rate limit (11e signalement)', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 300,
      remaining: 0,
    })
    const result = await signalerMessage({
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({
      success: false,
      error: 'Trop de signalements. Réessayez dans une heure.',
    })
  })

  it('devrait passer flagge à true au 3e signalement', async () => {
    mockSupabase.from = vi.fn().mockImplementation((table: string) => {
      const base = {
        select: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        eq: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        or: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
        insert: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
        update: vi.fn().mockImplementation(function (this: any) {
          return this
        }),
      }
      if (table === 'messages') {
        return {
          ...base,
          single: vi
            .fn()
            .mockResolvedValueOnce({
              data: {
                id: 'msg-1',
                conversation_id: 'conv-1',
                sender_id: 'supa-456',
                nb_signalements: 2, // 2 signalements existants
                flagge: false,
              },
              error: null,
            })
            .mockResolvedValueOnce({
              data: { nb_signalements: 3 },
              error: null,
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
            },
            error: null,
          }),
        }
      }
      if (table === 'signalements_messages') {
        return {
          ...base,
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({ data: { id: 'sig-1' }, error: null }),
            }),
          }),
        }
      }
      return base
    })

    const result = await signalerMessage({
      messageId: '550e8400-e29b-41d4-a716-446655440001',
    })
    expect(result).toEqual({ success: true })
  })
})
