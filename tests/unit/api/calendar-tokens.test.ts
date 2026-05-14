import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'

// Définir les variables d'environnement avant d'importer les modules qui les utilisent
process.env.DATABASE_URL = 'postgresql://localhost:5432/test'
process.env.PAYLOAD_SECRET = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2'
process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000'

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}))

vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

vi.mock('@/lib/calendar/token-gen', () => ({
  generateCalendarToken: vi.fn().mockReturnValue('newtoken'),
  maskToken: vi.fn().mockImplementation((t: string) => `${t.slice(0, 4)}...`),
  isValidTokenFormat: vi.fn().mockReturnValue(true),
}))

import { POST as postTokens, GET as getTokens } from '@/app/api/calendar-tokens/route'
import { POST as postRotate } from '@/app/api/calendar-tokens/[id]/rotate/route'
import { PATCH as patchToken, DELETE as deleteToken } from '@/app/api/calendar-tokens/[id]/route'

import { createServerClient } from '@/lib/supabase/server'
import { getPayload } from '@/lib/payload/getPayloadHMR'

const mockGetPayload = getPayload as unknown as ReturnType<typeof vi.fn>
const mockCreateServerClient = createServerClient as unknown as ReturnType<typeof vi.fn>

function mockAuthUser(userId: number | null) {
  mockCreateServerClient.mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: userId ? { id: `sb-${String(userId)}`, email: 'test@example.com' } : null },
      }),
    },
  })
}

function mockPayload(overrides?: Record<string, unknown>) {
  const base = {
    find: vi.fn().mockResolvedValue({ docs: [], totalDocs: 0 }),
    create: vi.fn().mockImplementation(({ data }) => Promise.resolve({ id: 1, ...data })),
    update: vi.fn().mockImplementation(({ data }) => Promise.resolve({ id: 1, ...data })),
    delete: vi.fn().mockResolvedValue({}),
    ...overrides,
  }
  mockGetPayload.mockResolvedValue(base)
  return base
}

describe('/api/calendar-tokens', () => {
  beforeAll(() => {
    vi.useFakeTimers()
  })
  afterAll(() => {
    vi.useRealTimers()
  })

  describe('POST', () => {
    it('refuse sans authentification', async () => {
      mockAuthUser(null)
      const req = new Request('http://localhost/api/calendar-tokens', {
        method: 'POST',
        body: JSON.stringify({
          sources: { version: 1, paroisses: [], types: [], liturgique: false, inscriptions: false },
        }),
      })
      const res = await postTokens(req)
      expect(res.status).toBe(401)
    })

    it('crée un token pour un user authentifié', async () => {
      mockAuthUser(42)
      const findMock = vi.fn().mockImplementation((args: { collection: string }) => {
        if (args.collection === 'utilisateurs') {
          return Promise.resolve({
            docs: [{ id: 42, supabase_uid: 'sb-42', paroisse: { id: 1, slug: 'bethleem' } }],
          })
        }
        return Promise.resolve({ docs: [], totalDocs: 0 })
      })
      mockPayload({
        find: findMock,
        create: vi.fn().mockResolvedValue({
          id: 1,
          token: 'abc123def456',
          label: 'Mon calendrier',
          sources: {
            version: 1,
            paroisses: ['bethleem'],
            types: ['messes'],
            liturgique: false,
            inscriptions: true,
          },
        }),
      })
      const req = new Request('http://localhost/api/calendar-tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: 'Mon calendrier',
          sources: {
            version: 1,
            paroisses: ['bethleem'],
            types: ['messes'],
            liturgique: false,
            inscriptions: true,
          },
        }),
      })
      const res = await postTokens(req)
      expect(res.status).toBe(201)
      const body = (await res.json()) as unknown as Record<string, unknown>
      expect(body.token).toBeDefined()
      expect(body.url).toContain('/api/calendar/perso/')
    })

    it('limite à 3 tokens actifs', async () => {
      mockAuthUser(42)
      mockPayload({
        find: vi.fn().mockResolvedValue({
          docs: [{ id: 1 }, { id: 2 }, { id: 3 }],
          totalDocs: 3,
        }),
      })
      const req = new Request('http://localhost/api/calendar-tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sources: { version: 1, paroisses: [], types: [], liturgique: false, inscriptions: false },
        }),
      })
      const res = await postTokens(req)
      expect(res.status).toBe(422)
      const body = (await res.json()) as unknown as Record<string, unknown>
      expect(body.error).toBe('max_tokens_exceeded')
    })
  })

  describe('GET', () => {
    it('liste les tokens du user', async () => {
      mockAuthUser(42)
      mockPayload({
        find: vi.fn().mockResolvedValue({
          docs: [
            {
              id: 1,
              token: 'abc123',
              label: 'A',
              sources: {},
              createdAt: '2026-05-01',
              lastAccessedAt: null,
            },
          ],
          totalDocs: 1,
        }),
      })
      const res = await getTokens()
      expect(res.status).toBe(200)
      const body = (await res.json()) as unknown as { tokens: { tokenMasked: string }[] }
      expect(body.tokens).toHaveLength(1)
      expect(body.tokens[0]!.tokenMasked).toBe('abc1...')
    })
  })

  describe('PATCH', () => {
    it('met à jour les sources', async () => {
      mockAuthUser(42)
      mockPayload({
        find: vi.fn().mockResolvedValue({
          docs: [
            {
              id: 1,
              token: 'abc',
              label: 'A',
              sources: {
                version: 1,
                paroisses: [],
                types: [],
                liturgique: false,
                inscriptions: false,
              },
            },
          ],
        }),
        update: vi.fn().mockResolvedValue({
          id: 1,
          token: 'abc',
          label: 'A',
          sources: {
            version: 1,
            paroisses: ['bethleem'],
            types: ['messes'],
            liturgique: true,
            inscriptions: false,
          },
        }),
      })
      const req = new Request('http://localhost/api/calendar-tokens/1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sources: {
            version: 1,
            paroisses: ['bethleem'],
            types: ['messes'],
            liturgique: true,
            inscriptions: false,
          },
        }),
      })
      const res = await patchToken(req, { params: Promise.resolve({ id: '1' }) })
      expect(res.status).toBe(200)
    })
  })

  describe('DELETE', () => {
    it('révoque le token', async () => {
      mockAuthUser(42)
      mockPayload({
        find: vi.fn().mockResolvedValue({ docs: [{ id: 1, token: 'abc' }] }),
        update: vi.fn().mockResolvedValue({ id: 1 }),
      })
      const req = new Request('http://localhost/api/calendar-tokens/1', { method: 'DELETE' })
      const res = await deleteToken(req, { params: Promise.resolve({ id: '1' }) })
      expect(res.status).toBe(200)
      const body = (await res.json()) as unknown as Record<string, unknown>
      expect(body.success).toBe(true)
    })
  })

  describe('rotate', () => {
    it('génère un nouveau token', async () => {
      mockAuthUser(42)
      mockPayload({
        find: vi
          .fn()
          .mockResolvedValue({ docs: [{ id: 1, token: 'oldtoken', label: 'A', sources: {} }] }),
        update: vi.fn().mockResolvedValue({ id: 1 }),
        create: vi.fn().mockResolvedValue({ id: 2, token: 'newtoken', label: 'A', sources: {} }),
      })
      const req = new Request('http://localhost/api/calendar-tokens/1/rotate', { method: 'POST' })
      const res = await postRotate(req, { params: Promise.resolve({ id: '1' }) })
      expect(res.status).toBe(200)
      const body = (await res.json()) as unknown as Record<string, unknown>
      expect(body.token).toBe('newtoken')
      expect(body.url).toContain('newtoken')
    })
  })
})
