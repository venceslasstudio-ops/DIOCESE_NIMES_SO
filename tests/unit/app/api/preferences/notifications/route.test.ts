import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFind = vi.fn()
const mockUpdate = vi.fn()

vi.mock('payload', () => ({
  getPayload: vi.fn(() => ({ find: mockFind, update: mockUpdate })),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(() =>
    Promise.resolve({ allowed: true, retryAfterSeconds: 0, remaining: 30 }),
  ),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import { GET, PATCH } from '@/app/api/preferences/notifications/route'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'

const defaultV2Prefs = {
  version: 2,
  byType: {
    annonces: { push: true, email: false, inApp: true },
    homelies: { push: true, email: false, inApp: true },
    evenements: { push: true, email: false, inApp: true },
    missions: { push: true, email: false, inApp: true },
    intentions: { push: true, email: false, inApp: true },
    commentaires: { push: false, email: false, inApp: true },
    messages: { push: true, email: false, inApp: true },
    vieParoisse: { push: true, email: false, inApp: true },
  },
  byParoisse: {},
  digestEmail: { enabled: false, weekday: 'wednesday' },
  quietHours: { enabled: false, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
}

describe('/api/preferences/notifications', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('GET', () => {
    it('retourne 401 si non authentifié', async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null)
      const res = await GET()
      expect(res.status).toBe(401)
    })

    it('retourne les prefs du user', async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        id: 1,
        notifPrefs: defaultV2Prefs,
      } as unknown as Awaited<ReturnType<typeof getCurrentUser>>)

      const res = await GET()
      expect(res.status).toBe(200)
      const json = (await res.json()) as unknown as Record<string, unknown>
      expect(json).toEqual(defaultV2Prefs)
    })
  })

  describe('PATCH', () => {
    it('retourne 401 si non authentifié', async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null)
      const req = new Request('http://localhost/api/preferences/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ byType: { annonces: { push: false } } }),
      })
      const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0])
      expect(res.status).toBe(401)
    })

    it('valide et merge les prefs', async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        id: 1,
        notifPrefs: defaultV2Prefs,
      } as unknown as Awaited<ReturnType<typeof getCurrentUser>>)

      mockFind.mockResolvedValue({
        docs: [{ id: 1, notifPrefs: defaultV2Prefs }],
      })
      mockUpdate.mockResolvedValue({ id: 1 })

      const req = new Request('http://localhost/api/preferences/notifications', {
        method: 'PATCH',
        body: JSON.stringify({
          byType: {
            annonces: { push: false },
          },
        }),
      })

      const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0])
      expect(res.status).toBe(200)
      const json = (await res.json()) as unknown as { byType: Record<string, { push: boolean }> }
      expect(json.byType.annonces!.push).toBe(false)
      expect(json.byType.homelies!.push).toBe(true)
    })

    it('rejette une timezone invalide (422)', async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        id: 1,
        notifPrefs: defaultV2Prefs,
      } as unknown as Awaited<ReturnType<typeof getCurrentUser>>)

      const req = new Request('http://localhost/api/preferences/notifications', {
        method: 'PATCH',
        body: JSON.stringify({
          quietHours: { tz: 'Fake/Timezone' },
        }),
      })

      const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0])
      expect(res.status).toBe(422)
    })

    it('rejette une paroisse inconnue (422)', async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        id: 1,
        notifPrefs: defaultV2Prefs,
      } as unknown as Awaited<ReturnType<typeof getCurrentUser>>)

      mockFind.mockResolvedValue({
        docs: [{ slug: 'bethleem' }],
      })

      const req = new Request('http://localhost/api/preferences/notifications', {
        method: 'PATCH',
        body: JSON.stringify({
          byParoisse: { 'unknown-paroisse': { enabled: true } },
        }),
      })

      const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0])
      expect(res.status).toBe(422)
    })

    it('retourne 429 si rate limit', async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        id: 1,
        notifPrefs: defaultV2Prefs,
      } as unknown as Awaited<ReturnType<typeof getCurrentUser>>)

      const { checkKVRateLimit } = await import('@/lib/rate-limit/kv')
      vi.mocked(checkKVRateLimit).mockResolvedValue({
        allowed: false,
        retryAfterSeconds: 45,
        remaining: 0,
      })

      const req = new Request('http://localhost/api/preferences/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ digestEmail: { enabled: true } }),
      })

      const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0])
      expect(res.status).toBe(429)
    })

    it('ne permet pas de modifier les prefs dun autre user (cross-user protection)', async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        id: 1,
        notifPrefs: defaultV2Prefs,
      } as unknown as Awaited<ReturnType<typeof getCurrentUser>>)

      const { checkKVRateLimit } = await import('@/lib/rate-limit/kv')
      vi.mocked(checkKVRateLimit).mockResolvedValue({
        allowed: true,
        retryAfterSeconds: 0,
        remaining: 29,
      })

      mockFind.mockResolvedValue({
        docs: [{ id: 1, notifPrefs: defaultV2Prefs }],
      })
      mockUpdate.mockResolvedValue({ id: 1 })

      const req = new Request('http://localhost/api/preferences/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ byType: { annonces: { push: false } } }),
      })

      const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0])
      expect(res.status).toBe(200)

      // Vérifier que l'update utilise bien l'id du user connecté (1), pas un autre
      const updateCall = mockUpdate.mock.calls[0]?.[0]
      expect(updateCall).toMatchObject({
        collection: 'utilisateurs',
        id: 1,
      })
    })
  })
})
