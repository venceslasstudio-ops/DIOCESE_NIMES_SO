/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from '@/app/api/moderation/signaler/route'
import { createServerClient } from '@/lib/supabase/server'

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(),
  buildConfig: vi.fn(),
}))

vi.mock('sanitize-html', () => ({
  default: vi.fn((str: string) => str),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi
    .fn()
    .mockResolvedValue({ allowed: true, retryAfterSeconds: 0, remaining: 4 }),
}))

vi.mock('@/lib/logger', () => ({
  getLogger: vi.fn(() => ({
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  })),
  logger: {
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    child: vi.fn(() => ({ warn: vi.fn(), error: vi.fn(), info: vi.fn() })),
  },
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    NEXT_PUBLIC_SITE_URL: undefined,
    NEXT_PUBLIC_PLAUSIBLE_DOMAIN: undefined,
  })),
}))

vi.mock('../../../payload.config', () => ({ default: {} }))

import { getPayload } from 'payload'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

describe('POST /api/moderation/signaler', () => {
  let mockPayload: {
    find: ReturnType<typeof vi.fn>
    findByID: ReturnType<typeof vi.fn>
    create: ReturnType<typeof vi.fn>
  }
  let mockSupabase: {
    auth: { getUser: ReturnType<typeof vi.fn> }
    from: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    vi.clearAllMocks()

    mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'supa-123' } }, error: null }),
      },
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi
              .fn()
              .mockResolvedValue({
                data: { id: 'comment-456', auteur_payload_id: '99' },
                error: null,
              }),
          }),
        }),
      }),
    }

    vi.mocked(createServerClient).mockResolvedValue(mockSupabase as any)

    mockPayload = {
      find: vi.fn(),
      findByID: vi.fn(),
      create: vi.fn().mockResolvedValue({ id: 999 }),
    }

    vi.mocked(getPayload).mockResolvedValue(mockPayload as any)
  })

  const createRequest = (body: Record<string, unknown>) =>
    new Request('http://localhost/api/moderation/signaler', {
      method: 'POST',
      body: JSON.stringify(body),
    }) as unknown as Parameters<typeof POST>[0]

  it('retourne 401 si non authentifié', async () => {
    mockSupabase.auth.getUser.mockResolvedValueOnce({
      data: { user: null },
      error: new Error('unauth'),
    })
    const res = await POST(createRequest({ type: 'annonce', targetId: '1', motif: 'spam' }))
    expect(res.status).toBe(401)
  })

  it('retourne 429 si rate limit dépassé', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValueOnce({
      allowed: false,
      retryAfterSeconds: 3500,
      remaining: 0,
    })
    const res = await POST(createRequest({ type: 'annonce', targetId: '1', motif: 'spam' }))
    expect(res.status).toBe(429)
  })

  it('retourne 400 si validation Zod échoue (type invalide)', async () => {
    const res = await POST(createRequest({ type: 'invalid_type', targetId: '1' }))
    expect(res.status).toBe(400)
    const json = (await res.json()) as { error: string }
    expect(json.error).toBe('Données invalides')
  })

  it('retourne 400 si body JSON invalide', async () => {
    const req = new Request('http://localhost/api/moderation/signaler', {
      method: 'POST',
      body: 'not-json',
    }) as unknown as Parameters<typeof POST>[0]
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('retourne 400 si ID annonce non entier positif', async () => {
    // Payload user lookup
    mockPayload.find.mockResolvedValueOnce({ docs: [{ id: 10 }] })
    const res = await POST(
      createRequest({ type: 'annonce', targetId: 'not-a-number', motif: 'spam' }),
    )
    expect(res.status).toBe(400)
    const json = (await res.json()) as { error: string }
    expect(json.error).toMatch(/Format ID/)
  })

  it('retourne 404 si annonce introuvable', async () => {
    mockPayload.find.mockResolvedValueOnce({ docs: [{ id: 10 }] })
    mockPayload.findByID.mockRejectedValueOnce(new Error('not found'))
    const res = await POST(createRequest({ type: 'annonce', targetId: '999', motif: 'spam' }))
    expect(res.status).toBe(404)
  })

  it('retourne 400 si on essaie de signaler sa propre annonce (server-side check)', async () => {
    // Payload user = 10
    mockPayload.find.mockResolvedValueOnce({ docs: [{ id: 10 }] })
    // Annonce auteur = 10 (même utilisateur)
    mockPayload.findByID.mockResolvedValueOnce({ id: 1, auteur: { id: 10 } })

    const res = await POST(createRequest({ type: 'annonce', targetId: '1', motif: 'spam' }))
    expect(res.status).toBe(400)
    const json = (await res.json()) as { error: string }
    expect(json.error).toMatch(/propre contenu/)
  })

  it('retourne 400 en cas de doublon 24h', async () => {
    // User lookup (id=10), annonce auteur=99 (différent)
    mockPayload.find.mockResolvedValueOnce({ docs: [{ id: 10 }] })
    mockPayload.findByID.mockResolvedValueOnce({ id: 1, auteur: { id: 99 } })
    // Anti-doublon : rapport existant trouvé
    mockPayload.find.mockResolvedValueOnce({ totalDocs: 1 })

    const res = await POST(createRequest({ type: 'annonce', targetId: '1', motif: 'spam' }))
    expect(res.status).toBe(400)
    const json = (await res.json()) as { error: string }
    expect(json.error).toMatch(/déjà signalé/)
  })

  it('crée un ticket avec succès pour une annonce', async () => {
    mockPayload.find.mockResolvedValueOnce({ docs: [{ id: 10 }] })
    mockPayload.findByID.mockResolvedValueOnce({ id: 1, auteur: { id: 99 } })
    mockPayload.find.mockResolvedValueOnce({ totalDocs: 0 })

    const res = await POST(
      createRequest({
        type: 'annonce',
        targetId: '1',
        motif: 'spam',
        details: 'contenu problématique',
      }),
    )
    expect(res.status).toBe(200)
    const json = (await res.json()) as { success: boolean; ticketId: number }
    expect(json.success).toBe(true)
    expect(json.ticketId).toBe(999)

    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'moderation-tickets',
        data: expect.objectContaining({ motif: 'spam', targetId: '1', signalePar: 10 }),
      }),
    )
  })

  it('crée un ticket avec succès pour un commentaire', async () => {
    mockPayload.find.mockResolvedValueOnce({ docs: [{ id: 10 }] })
    // from().select().eq().single() → commentaire avec auteur_payload_id='99'
    mockPayload.find.mockResolvedValueOnce({ totalDocs: 0 })

    const res = await POST(
      createRequest({ type: 'commentaire', targetId: 'uuid-abc-123', motif: 'inapproprie' }),
    )
    expect(res.status).toBe(200)
    const json = (await res.json()) as { success: boolean }
    expect(json.success).toBe(true)
  })
})
