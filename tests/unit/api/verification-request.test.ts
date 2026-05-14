import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST as requestPost } from '@/app/api/verification/request/route'
import { POST as withdrawPost } from '@/app/api/verification/withdraw/route'
import { GET as meGet } from '@/app/api/verification/me/route'
import { POST as takePost } from '@/app/api/admin/verification/[id]/take/route'
import { POST as acceptPost } from '@/app/api/admin/verification/[id]/accept/route'
import { POST as rejectPost } from '@/app/api/admin/verification/[id]/reject/route'
import { createServerClient } from '@/lib/supabase/server'

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(),
  buildConfig: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi
    .fn()
    .mockResolvedValue({ allowed: true, retryAfterSeconds: 0, remaining: 2 }),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
  },
}))

vi.mock('@/lib/notifications/create-notification', () => ({
  createNotification: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/lib/email/resend', () => ({
  sendEmail: vi.fn().mockResolvedValue({ id: 'email-123' }),
}))

vi.mock('../../../payload.config', () => ({ default: {} }))

import { getPayload } from 'payload'

describe('Verification API', () => {
  let mockPayload: any
  let mockSupabase: any

  beforeEach(() => {
    vi.clearAllMocks()

    mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'supa-123' } }, error: null }),
      },
    }
    vi.mocked(createServerClient).mockResolvedValue(mockSupabase)

    mockPayload = {
      find: vi.fn(),
      create: vi.fn().mockResolvedValue({ id: 42 }),
      update: vi.fn().mockResolvedValue({ id: 1 }),
    }
    vi.mocked(getPayload).mockResolvedValue(mockPayload)
  })

  const createRequest = (body: Record<string, unknown>, method = 'POST') =>
    new Request('http://localhost/api/verification/request', {
      method,
      body: JSON.stringify(body),
    }) as any

  describe('GET /api/verification/me', () => {
    it('retourne 401 si non authentifié', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: null })
      const res = await meGet({} as any)
      expect(res.status).toBe(401)
    })

    it('retourne verified si user.verifie=true', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 1, verifie: true, nom: 'Test', email: 't@t.fr' }],
      })
      const res = await meGet({} as any)
      expect(res.status).toBe(200)
      const json = (await res.json()) as unknown as Record<string, unknown>
      expect(json.status).toBe('verified')
    })

    it('retourne unverified si pas de demande', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 1, verifie: false, nom: 'Test', email: 't@t.fr' }],
      })
      mockPayload.find.mockResolvedValueOnce({ docs: [] })
      const res = await meGet({} as any)
      expect(res.status).toBe(200)
      const json = (await res.json()) as unknown as Record<string, unknown>
      expect(json.status).toBe('unverified')
    })
  })

  describe('POST /api/verification/request', () => {
    it('retourne 401 si non authentifié', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: null })
      const res = await requestPost(
        createRequest({ paroisseId: 1, nomComplet: 'Test', charteAcceptee: true }),
      )
      expect(res.status).toBe(401)
    })

    it('retourne 409 si déjà vérifié', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 1, verifie: true, nom: 'Test', email: 't@t.fr' }],
      })
      const res = await requestPost(
        createRequest({ paroisseId: 1, nomComplet: 'Test', charteAcceptee: true }),
      )
      expect(res.status).toBe(409)
    })

    it('retourne 422 si Zod invalide', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 1, verifie: false, nom: 'Test', email: 't@t.fr' }],
      })
      const res = await requestPost(createRequest({ paroisseId: 'bad', nomComplet: '' }))
      expect(res.status).toBe(422)
    })

    it('crée une demande avec succès', async () => {
      mockPayload.find
        .mockResolvedValueOnce({ docs: [{ id: 1, verifie: false, nom: 'Test', email: 't@t.fr' }] }) // getCurrentUser
        .mockResolvedValueOnce({ docs: [{ id: 1, verifie: false }] }) // can-request: user check
        .mockResolvedValueOnce({ docs: [] }) // can-request: pending
        .mockResolvedValueOnce({ docs: [] }) // can-request: history
        .mockResolvedValueOnce({ docs: [{ id: 2, nom: 'Bethléem' }] }) // paroisse

      const res = await requestPost(
        createRequest({
          paroisseId: 2,
          nomComplet: 'Test User',
          charteAcceptee: true,
          source: 'profil',
        }),
      )
      expect(res.status).toBe(201)
      const json = (await res.json()) as unknown as Record<string, unknown>
      expect(json.request).toBeDefined()
    })
  })

  describe('POST /api/verification/withdraw', () => {
    it('retourne 409 si pas de demande en cours', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 1, verifie: false, nom: 'Test', email: 't@t.fr' }],
      })
      mockPayload.find.mockResolvedValueOnce({ docs: [] })
      const res = await withdrawPost({} as any)
      expect(res.status).toBe(409)
    })

    it('retire une demande en attente', async () => {
      mockPayload.find
        .mockResolvedValueOnce({ docs: [{ id: 1, verifie: false, nom: 'Test', email: 't@t.fr' }] })
        .mockResolvedValueOnce({ docs: [{ id: 10, status: 'en_attente' }] })

      const res = await withdrawPost({} as any)
      expect(res.status).toBe(200)
      expect(mockPayload.update).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'verification-requests',
          id: 10,
          data: expect.objectContaining({ status: 'retire' }),
        }),
      )
    })
  })

  describe('POST /api/admin/verification/[id]/take', () => {
    it('retourne 403 si non modérateur', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 1, verifie: false, nom: 'Test', email: 't@t.fr', role: 'utilisateur' }],
      })
      const res = await takePost({} as any, { params: Promise.resolve({ id: '10' }) })
      expect(res.status).toBe(403)
    })

    it('retourne 409 si la demande nest pas en_attente', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 2, verifie: true, nom: 'Modo', email: 'm@t.fr', role: 'moderateur' }],
      })
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 10, status: 'en_traitement', user: 1 }],
      })
      const res = await takePost({} as any, { params: Promise.resolve({ id: '10' }) })
      expect(res.status).toBe(409)
    })

    it('prend en charge une demande en attente', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 2, verifie: true, nom: 'Modo', email: 'm@t.fr', role: 'moderateur' }],
      })
      mockPayload.find.mockResolvedValueOnce({ docs: [{ id: 10, status: 'en_attente', user: 1 }] })
      const res = await takePost({} as any, { params: Promise.resolve({ id: '10' }) })
      expect(res.status).toBe(200)
      expect(mockPayload.update).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'verification-requests',
          id: 10,
          data: expect.objectContaining({ status: 'en_traitement', traitePar: 2 }),
        }),
      )
    })
  })

  describe('POST /api/admin/verification/[id]/accept', () => {
    it('retourne 403 si non modérateur', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 1, verifie: false, nom: 'Test', email: 't@t.fr', role: 'utilisateur' }],
      })
      const res = await acceptPost({} as any, { params: Promise.resolve({ id: '10' }) })
      expect(res.status).toBe(403)
    })

    it('retourne 403 si auto-accept (self-verify)', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 1, verifie: true, nom: 'Modo', email: 'm@t.fr', role: 'moderateur' }],
      })
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 10, status: 'en_traitement', user: 1 }],
      })
      const res = await acceptPost({} as any, { params: Promise.resolve({ id: '10' }) })
      expect(res.status).toBe(403)
    })

    it('accepte une demande et met à jour user.verifie', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 2, verifie: true, nom: 'Modo', email: 'm@t.fr', role: 'moderateur' }],
      })
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 10, status: 'en_attente', user: { id: 1, email: 't@t.fr', nom: 'Test' } }],
      })
      const res = await acceptPost({} as any, { params: Promise.resolve({ id: '10' }) })
      expect(res.status).toBe(200)
      expect(mockPayload.update).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'verification-requests',
          id: 10,
          data: expect.objectContaining({ status: 'accepte' }),
        }),
      )
      expect(mockPayload.update).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'utilisateurs',
          id: 1,
          data: expect.objectContaining({ verifie: true }),
        }),
      )
    })
  })

  describe('POST /api/admin/verification/[id]/reject', () => {
    it('retourne 403 si non modérateur', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 1, verifie: false, nom: 'Test', email: 't@t.fr', role: 'utilisateur' }],
      })
      const res = await rejectPost(
        new Request('http://localhost/api/admin/verification/10/reject', {
          method: 'POST',
          body: JSON.stringify({ motifRefus: 'test' }),
        }) as any,
        { params: Promise.resolve({ id: '10' }) },
      )
      expect(res.status).toBe(403)
    })

    it('retourne 403 si auto-reject', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 1, verifie: true, nom: 'Modo', email: 'm@t.fr', role: 'moderateur' }],
      })
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 10, status: 'en_traitement', user: 1 }],
      })
      const res = await rejectPost(
        new Request('http://localhost/api/admin/verification/10/reject', {
          method: 'POST',
          body: JSON.stringify({ motifRefus: 'test' }),
        }) as any,
        { params: Promise.resolve({ id: '10' }) },
      )
      expect(res.status).toBe(403)
    })

    it('refuse une demande avec motif', async () => {
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 2, verifie: true, nom: 'Modo', email: 'm@t.fr', role: 'moderateur' }],
      })
      mockPayload.find.mockResolvedValueOnce({
        docs: [{ id: 10, status: 'en_attente', user: { id: 1, email: 't@t.fr', nom: 'Test' } }],
      })
      const res = await rejectPost(
        new Request('http://localhost/api/admin/verification/10/reject', {
          method: 'POST',
          body: JSON.stringify({ motifRefus: 'Informations incorrectes' }),
        }) as any,
        { params: Promise.resolve({ id: '10' }) },
      )
      expect(res.status).toBe(200)
      expect(mockPayload.update).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'verification-requests',
          id: 10,
          data: expect.objectContaining({
            status: 'refuse',
            motifRefus: 'Informations incorrectes',
          }),
        }),
      )
    })
  })
})
