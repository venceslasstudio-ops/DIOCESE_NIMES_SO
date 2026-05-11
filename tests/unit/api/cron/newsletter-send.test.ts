/**
 * @vitest-environment node
 */
/* eslint-disable @typescript-eslint/require-await, @typescript-eslint/no-unsafe-assignment */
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
const mockCount = vi.fn()
const mockFindByID = vi.fn()

vi.mock('payload', () => ({
  getPayload: vi.fn(async () => ({
    find: mockFind,
    create: mockCreate,
    update: mockUpdate,
    findGlobal: mockFindGlobal,
    count: mockCount,
    findByID: mockFindByID,
  })),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/notifications/compose-digest', () => ({
  currentWeekISO: vi.fn(() => '2026-W20'),
}))

vi.mock('@/lib/notifications/digest-recipients', () => ({
  getDigestRecipients: vi.fn(async () => [
    { id: 1, email: 'user1@test.com', firstName: 'Alice', followedParoisseSlugs: ['bethleem'] },
    { id: 2, email: 'user2@test.com', firstName: 'Bob', followedParoisseSlugs: [] },
  ]),
}))

vi.mock('@/lib/notifications/send-digest-batch', () => ({
  sendDigestBatch: vi.fn(async () => ({
    successCount: 2,
    errorCount: 0,
    errorSummary: {},
    deliveries: [
      { userId: 1, messageId: 'msg-1' },
      { userId: 2, messageId: 'msg-2' },
    ],
  })),
}))

vi.mock('@/lib/notifications/create-notification', () => ({
  createNotification: vi.fn(),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

// ─── Import après mocks ────────────────────────────────────────────────────

const { POST } = await import('@/app/api/cron/newsletter-send/route')

// ─── Helpers ────────────────────────────────────────────────────────────────

interface CronSendBody {
  ok?: boolean
  action?: string
  weekISO?: string
  runId?: number
  successCount?: number
  errorCount?: number
  recipientsCount?: number
  error?: string
}

function makeReq(auth: string | null = 'Bearer valid-token-32chars-aaaaaaaaaaaaa') {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (auth) headers.authorization = auth
  return new NextRequest('http://localhost/api/cron/newsletter-send', { method: 'POST', headers })
}

async function parseBody(res: Response): Promise<CronSendBody> {
  return res.json() as Promise<CronSendBody>
}

const VALIDATED_RUN = {
  id: 42,
  weekISO: '2026-W20',
  status: 'validated',
  composedAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
  previewSnapshot: {
    weekISO: '2026-W20',
    weekLabel: 'Semaine du...',
    isEmpty: false,
    totalCount: 3,
    hiddenCounts: {},
    sections: {
      annoncesNouvelles: [],
      evenementsAVenir: [],
      homeliesPubliees: [],
      missionsOuvertes: [],
      intentionsRecentes: [],
      vieParoisse: [],
    },
  },
}

const SUPER_ADMIN = { id: 99, role: 'super-admin', archived: false }

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('POST /api/cron/newsletter-send', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Default: no blocked emails in newsletter-subscribers, one super-admin
    mockFind.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'digest-runs') return { docs: [VALIDATED_RUN] }
      if (collection === 'newsletter-subscribers') return { docs: [] }
      if (collection === 'utilisateurs') return { docs: [SUPER_ADMIN] }
      return { docs: [] }
    })
    mockFindGlobal.mockResolvedValue({ digestAutoValidateAfterHours: 0 })
    mockUpdate.mockResolvedValue({})
  })

  it('rejects unauthorized requests', async () => {
    const res = await POST(makeReq('Bearer wrong'))
    expect(res.status).toBe(401)
  })

  it('returns already_sent when run is already sent', async () => {
    mockFind.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'digest-runs') return { docs: [{ ...VALIDATED_RUN, status: 'sent' }] }
      return { docs: [] }
    })
    const res = await POST(makeReq())
    const body = await parseBody(res)
    expect(body.action).toBe('already_sent')
  })

  it('returns no_run when no run exists for this week', async () => {
    mockFind.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'digest-runs') return { docs: [] }
      return { docs: [] }
    })
    const res = await POST(makeReq())
    const body = await parseBody(res)
    expect(body.action).toBe('no_run')
  })

  it('returns still_composing when run is still composing', async () => {
    mockFind.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'digest-runs') return { docs: [{ ...VALIDATED_RUN, status: 'composing' }] }
      return { docs: [] }
    })
    const res = await POST(makeReq())
    const body = await parseBody(res)
    expect(body.action).toBe('still_composing')
  })

  it('returns cancelled when run is cancelled', async () => {
    mockFind.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'digest-runs') return { docs: [{ ...VALIDATED_RUN, status: 'cancelled' }] }
      return { docs: [] }
    })
    const res = await POST(makeReq())
    const body = await parseBody(res)
    expect(body.action).toBe('cancelled')
  })

  it('returns skipped_unvalidated when awaiting_validation and auto-validate disabled', async () => {
    mockFind.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'digest-runs') return { docs: [{ ...VALIDATED_RUN, status: 'awaiting_validation' }] }
      if (collection === 'utilisateurs') return { docs: [SUPER_ADMIN] }
      return { docs: [] }
    })
    mockFindGlobal.mockResolvedValue({ digestAutoValidateAfterHours: 0 })
    const res = await POST(makeReq())
    const body = await parseBody(res)
    expect(body.action).toBe('skipped_unvalidated')
  })

  it('auto-validates when awaiting_validation and deadline passed', async () => {
    const { sendDigestBatch } = await import('@/lib/notifications/send-digest-batch')
    const oldRun = {
      ...VALIDATED_RUN,
      status: 'awaiting_validation',
      composedAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
    }
    mockFind.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'digest-runs') return { docs: [oldRun] }
      if (collection === 'newsletter-subscribers') return { docs: [] }
      if (collection === 'utilisateurs') return { docs: [SUPER_ADMIN] }
      return { docs: [] }
    })
    mockFindGlobal.mockResolvedValue({ digestAutoValidateAfterHours: 3 })

    const res = await POST(makeReq())
    const body = await parseBody(res)
    // Should have auto-validated and proceeded to send
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'validated' }) }),
    )
    expect(vi.mocked(sendDigestBatch)).toHaveBeenCalled()
    expect(body.ok).toBe(true)
  })

  it('skips awaiting_validation when deadline not yet passed', async () => {
    mockFind.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'digest-runs') return { docs: [{
        ...VALIDATED_RUN,
        status: 'awaiting_validation',
        composedAt: new Date(Date.now() - 1 * 3_600_000).toISOString(), // 1h ago
      }] }
      if (collection === 'utilisateurs') return { docs: [SUPER_ADMIN] }
      return { docs: [] }
    })
    mockFindGlobal.mockResolvedValue({ digestAutoValidateAfterHours: 3 }) // 3h needed

    const res = await POST(makeReq())
    const body = await parseBody(res)
    expect(body.action).toBe('skipped_unvalidated')
  })

  it('sends digest for validated run and returns sent action', async () => {
    const res = await POST(makeReq())
    const body = await parseBody(res)
    expect(body.ok).toBe(true)
    expect(body.action).toBe('sent')
    expect(body.successCount).toBe(2)
    expect(body.weekISO).toBe('2026-W20')
    // Should mark as sending then sent
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'sending' }) }),
    )
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'sent' }) }),
    )
  })

  it('excludes newsletter-subscribers with bounced/unsubscribed status', async () => {
    const { getDigestRecipients } = await import('@/lib/notifications/digest-recipients')
    vi.mocked(getDigestRecipients).mockResolvedValueOnce([
      { id: 1, email: 'blocked@test.com', firstName: 'Blocked', followedParoisseSlugs: [] },
      { id: 2, email: 'ok@test.com', firstName: 'Ok', followedParoisseSlugs: [] },
    ])

    mockFind.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'digest-runs') return { docs: [VALIDATED_RUN] }
      if (collection === 'newsletter-subscribers') return { docs: [{ email: 'blocked@test.com' }] }
      if (collection === 'utilisateurs') return { docs: [SUPER_ADMIN] }
      return { docs: [] }
    })

    const { sendDigestBatch } = await import('@/lib/notifications/send-digest-batch')
    const res = await POST(makeReq())
    expect(res.status).toBe(200)
    // sendDigestBatch should be called with only the unblocked recipient
    const callArgs = vi.mocked(sendDigestBatch).mock.calls[0]
    expect(callArgs?.[3]).toHaveLength(1)
    expect(callArgs?.[3]?.[0]?.email).toBe('ok@test.com')
  })

  it('marks run as error when >10% of sends fail', async () => {
    const { sendDigestBatch } = await import('@/lib/notifications/send-digest-batch')
    vi.mocked(sendDigestBatch).mockResolvedValueOnce({
      successCount: 8,
      errorCount: 2,
      errorSummary: { 'Resend 500': 2 },
      deliveries: [],
    })

    mockFind.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'digest-runs') return { docs: [VALIDATED_RUN] }
      if (collection === 'newsletter-subscribers') return { docs: [] }
      if (collection === 'utilisateurs') return { docs: [SUPER_ADMIN] }
      return { docs: [] }
    })

    const { getDigestRecipients } = await import('@/lib/notifications/digest-recipients')
    vi.mocked(getDigestRecipients).mockResolvedValueOnce(
      Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        email: `u${String(i)}@test.com`,
        firstName: 'U',
        followedParoisseSlugs: [],
      })),
    )

    const res = await POST(makeReq())
    const body = await parseBody(res)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'error' }) }),
    )
    expect(body.action).toBe('error')
  })
})
