/**
 * @vitest-environment node
 */
/* eslint-disable @typescript-eslint/require-await, @typescript-eslint/dot-notation, @typescript-eslint/no-unsafe-assignment */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// ─── Mocks ─────────────────────────────────────────────────────────────────

vi.mock('@/lib/push/cron-auth', () => ({
  verifyCronToken: vi.fn((h: string | null) => h === 'Bearer valid-token-32chars-aaaaaaaaaaaaa'),
}))

const mockFind = vi.fn()
const mockCreate = vi.fn()
const mockUpdate = vi.fn()
const mockFindGlobal = vi.fn()

vi.mock('payload', () => ({
  getPayload: vi.fn(async () => ({
    find: mockFind,
    create: mockCreate,
    update: mockUpdate,
    findGlobal: mockFindGlobal,
  })),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/notifications/compose-digest', () => ({
  composeDigest: vi.fn(),
  currentWeekISO: vi.fn(() => '2026-W20'),
}))

vi.mock('@/lib/notifications/digest-recipients', () => ({
  getDigestRecipients: vi.fn(),
  digestRecipientFromUser: vi.fn(() => ({
    id: 1,
    email: 'admin@test.com',
    firstName: 'Admin',
    followedParoisseSlugs: [],
  })),
}))

vi.mock('@/lib/notifications/send-digest-pilot', () => ({
  sendDigestPilot: vi.fn(async () => [{ email: 'admin@test.com', ok: true }]),
}))

vi.mock('@/lib/notifications/create-notification', () => ({
  createNotification: vi.fn(),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

// ─── Import après mocks ────────────────────────────────────────────────────

const { POST } = await import('@/app/api/cron/newsletter-compose/route')
const { composeDigest, currentWeekISO } = await import('@/lib/notifications/compose-digest')

const mockComposeDigest = vi.mocked(composeDigest)
const mockCurrentWeekISO = vi.mocked(currentWeekISO)

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeRequest(authHeader: string | null = 'Bearer valid-token-32chars-aaaaaaaaaaaaa') {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (authHeader) headers['authorization'] = authHeader
  headers['x-cron-source'] = 'cloudflare-worker'
  return new NextRequest('http://localhost/api/cron/newsletter-compose', {
    method: 'POST',
    headers,
  })
}

const EMPTY_SNAPSHOT = {
  weekISO: '2026-W20',
  weekLabel: 'Semaine du 11 au 17 mai 2026',
  isEmpty: true,
  totalCount: 0,
  hiddenCounts: {
    annoncesNouvelles: 0,
    evenementsAVenir: 0,
    homeliesPubliees: 0,
    missionsOuvertes: 0,
    intentionsRecentes: 0,
    vieParoisse: 0,
  },
  sections: {
    annoncesNouvelles: [],
    evenementsAVenir: [],
    homeliesPubliees: [],
    missionsOuvertes: [],
    intentionsRecentes: [],
    vieParoisse: [],
  },
}

const FULL_SNAPSHOT = { ...EMPTY_SNAPSHOT, isEmpty: false, totalCount: 5 }

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('POST /api/cron/newsletter-compose', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCurrentWeekISO.mockReturnValue('2026-W20')
    // Pas de run existant par défaut
    mockFind.mockResolvedValue({ docs: [] })
    // findGlobal retourne un settings vide
    mockFindGlobal.mockResolvedValue({ digestPilotEmails: [] })
    // create retourne un run minimal
    mockCreate.mockResolvedValue({
      id: 1,
      weekISO: '2026-W20',
      status: 'composing',
      recipientsCount: 0,
      errorCount: 0,
      successCount: 0,
      pilotRecipientIds: [],
    })
    // update retourne un run modifié
    mockUpdate.mockResolvedValue({ id: 1 })
  })

  describe('Auth bearer obligatoire', () => {
    it('retourne 401 sans header Authorization', async () => {
      const res = await POST(makeRequest(null))
      expect(res.status).toBe(401)
      const body = (await res.json()) as Record<string, unknown>
      expect(body.error).toBeTruthy()
    })

    it('retourne 401 avec token invalide', async () => {
      const res = await POST(makeRequest('Bearer wrong-token'))
      expect(res.status).toBe(401)
    })

    it('accepte un token valide', async () => {
      mockComposeDigest.mockResolvedValue(FULL_SNAPSHOT)
      mockFind
        .mockResolvedValueOnce({ docs: [] }) // no existing run
        .mockResolvedValueOnce({
          docs: [{ id: 1, role: 'super-admin', email: 'admin@test.com', archived: false }],
        }) // pilot users
      const res = await POST(makeRequest())
      expect(res.status).toBe(200)
    })
  })

  describe('Idempotence weekISO', () => {
    it('ne re-compose pas si un run awaiting_validation existe', async () => {
      mockFind.mockResolvedValue({
        docs: [{ id: 42, weekISO: '2026-W20', status: 'awaiting_validation' }],
      })
      const res = await POST(makeRequest())
      expect(res.status).toBe(200)
      const body = (await res.json()) as Record<string, unknown>
      expect(body.action).toBe('already_composed')
      expect(body.runId).toBe(42)
      expect(mockCreate).not.toHaveBeenCalled()
    })

    it('ne re-compose pas si un run validated existe', async () => {
      mockFind.mockResolvedValue({
        docs: [{ id: 5, weekISO: '2026-W20', status: 'validated' }],
      })
      const res = await POST(makeRequest())
      const body = (await res.json()) as Record<string, unknown>
      expect(body.action).toBe('already_composed')
    })

    it('ne re-compose pas si un run sent existe', async () => {
      mockFind.mockResolvedValue({
        docs: [{ id: 5, weekISO: '2026-W20', status: 'sent' }],
      })
      const res = await POST(makeRequest())
      const body = (await res.json()) as Record<string, unknown>
      expect(body.action).toBe('already_composed')
    })

    it('crée un run si aucun run pour la semaine', async () => {
      mockFind.mockResolvedValue({ docs: [] })
      mockComposeDigest.mockResolvedValue(FULL_SNAPSHOT)
      await POST(makeRequest())
      expect(mockCreate).toHaveBeenCalledOnce()
    })
  })

  describe('Snapshot vide → cancelled', () => {
    it('annule le run si snapshot isEmpty', async () => {
      mockComposeDigest.mockResolvedValue(EMPTY_SNAPSHOT)
      const res = await POST(makeRequest())
      expect(res.status).toBe(200)
      const body = (await res.json()) as Record<string, unknown>
      expect(body.action).toBe('skipped_empty')
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'cancelled', cancelledReason: 'empty_snapshot' }),
        }),
      )
    })
  })

  describe('Composition réussie', () => {
    it('passe le run en awaiting_validation', async () => {
      mockComposeDigest.mockResolvedValue(FULL_SNAPSHOT)
      mockFind
        .mockResolvedValueOnce({ docs: [] }) // Pas de run existant
        .mockResolvedValueOnce({
          docs: [{ id: 1, role: 'super-admin', email: 'a@b.com', archived: false }],
        }) // pilot users
      const res = await POST(makeRequest())
      expect(res.status).toBe(200)
      const body = (await res.json()) as Record<string, unknown>
      expect(body.action).toBe('composed')
      // Le dernier update doit mettre awaiting_validation
      const lastUpdateCall = mockUpdate.mock.calls[mockUpdate.mock.calls.length - 1] as unknown[]
      const lastUpdateArgs = lastUpdateCall[0] as Record<string, unknown>
      expect((lastUpdateArgs.data as Record<string, unknown>).status).toBe('awaiting_validation')
    })
  })
})
