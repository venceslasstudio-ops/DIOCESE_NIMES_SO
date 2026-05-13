/**
 * @vitest-environment node
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Mocks ─────────────────────────────────────────────────────────────────

vi.mock('server-only', () => ({}))

const mockResendSend = vi.fn()
vi.mock('@/lib/email/resend', () => ({
  getResendClient: vi.fn(() => ({ emails: { send: mockResendSend } })),
}))

vi.mock('@/lib/notifications/render-digest', () => ({
  filterSnapshotForRecipient: vi.fn((_snapshot: unknown, _slugs: unknown) => _snapshot),
  renderDigest: vi.fn(async (_snapshot: unknown, _recipient: unknown) => ({
    html: `<p>Hello</p>`,
    text: `Hello`,
    subject: `Digest W20`,
    preheader: `This week`,
  })),
}))

const mockPayloadCreate = vi.fn()
const mockPayload = { create: mockPayloadCreate }

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    RESEND_FROM_EMAIL: 'noreply@test.com',
    SITE_URL: 'https://test.com',
    NEXT_PUBLIC_SITE_URL: 'https://test.com',
    RESEND_BATCH_SIZE: 50,
    RESEND_BATCH_PAUSE_MS: 0, // 0ms for speed in tests
  })),
}))

// ─── Import après mocks ────────────────────────────────────────────────────

const { sendDigestBatch } = await import('@/lib/notifications/send-digest-batch')
const { filterSnapshotForRecipient } = await import('@/lib/notifications/render-digest')

const HIDDEN_COUNTS = {
  annoncesNouvelles: 0,
  evenementsAVenir: 0,
  homeliesPubliees: 0,
  missionsOuvertes: 0,
  intentionsRecentes: 0,
  vieParoisse: 0,
}

const SNAPSHOT = {
  weekISO: '2026-W20',
  weekLabel: 'test',
  isEmpty: false,
  totalCount: 1,
  hiddenCounts: HIDDEN_COUNTS,
  sections: {
    annoncesNouvelles: [],
    evenementsAVenir: [],
    homeliesPubliees: [],
    missionsOuvertes: [],
    intentionsRecentes: [],
    vieParoisse: [],
  },
}

function makeRecipients(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    email: `user${String(i + 1)}@test.com`,
    firstName: `User${String(i + 1)}`,
    followedParoisseSlugs: ['bethleem'],
  }))
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('sendDigestBatch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockResendSend.mockResolvedValue({ data: { id: 'msg-123' }, error: null })
    mockPayloadCreate.mockResolvedValue({ id: 1 })
    vi.mocked(filterSnapshotForRecipient).mockReturnValue(SNAPSHOT)
  })

  it('sends 100 recipients in 2 batches of 50', async () => {
    const recipients = makeRecipients(100)
    const result = await sendDigestBatch(mockPayload as never, 1, '2026-W20', recipients, SNAPSHOT)
    expect(result.successCount).toBe(100)
    expect(result.errorCount).toBe(0)
    // Should have created 100 delivery records
    expect(mockPayloadCreate).toHaveBeenCalledTimes(100)
  })

  it('skips recipient with no email', async () => {
    const recipients = [
      { id: 1, email: undefined, firstName: 'NoEmail', followedParoisseSlugs: [] },
      { id: 2, email: 'ok@test.com', firstName: 'Ok', followedParoisseSlugs: [] },
    ]
    const result = await sendDigestBatch(mockPayload as never, 1, '2026-W20', recipients, SNAPSHOT)
    expect(result.successCount).toBe(1)
    expect(mockResendSend).toHaveBeenCalledTimes(1)
  })

  it('skips recipient when filtered snapshot is empty', async () => {
    vi.mocked(filterSnapshotForRecipient).mockReturnValueOnce({ ...SNAPSHOT, isEmpty: true })
    vi.mocked(filterSnapshotForRecipient).mockReturnValue(SNAPSHOT)
    const recipients = makeRecipients(2)
    const result = await sendDigestBatch(mockPayload as never, 1, '2026-W20', recipients, SNAPSHOT)
    expect(result.successCount).toBe(1)
  })

  it('retries on 429 and succeeds on second attempt', async () => {
    let callCount = 0
    mockResendSend.mockImplementation(async () => {
      callCount++
      if (callCount === 1) {
        return { data: null, error: { message: 'rate limited', statusCode: 429 } }
      }
      return { data: { id: 'msg-retry' }, error: null }
    })
    const result = await sendDigestBatch(
      mockPayload as never,
      1,
      '2026-W20',
      makeRecipients(1),
      SNAPSHOT,
    )
    expect(result.successCount).toBe(1)
    expect(callCount).toBe(2)
  })

  it('does not retry on 4xx non-429 error', async () => {
    mockResendSend.mockResolvedValue({
      data: null,
      error: { message: 'invalid email', statusCode: 422 },
    })
    const result = await sendDigestBatch(
      mockPayload as never,
      1,
      '2026-W20',
      makeRecipients(1),
      SNAPSHOT,
    )
    expect(result.successCount).toBe(0)
    expect(result.errorCount).toBe(1)
    // Should only have called once (no retry)
    expect(mockResendSend).toHaveBeenCalledTimes(1)
  })

  it('one error does not stop the batch (Promise.allSettled)', async () => {
    // Use a 4xx error (no retry) for recipient 2 so the test is fast
    mockResendSend.mockImplementation(async (args: { to: string }) => {
      if (args.to === 'user2@test.com') {
        return { data: null, error: { message: 'invalid email', statusCode: 400 } }
      }
      return { data: { id: `msg-${args.to}` }, error: null }
    })
    const result = await sendDigestBatch(
      mockPayload as never,
      1,
      '2026-W20',
      makeRecipients(3),
      SNAPSHOT,
    )
    expect(result.successCount).toBe(2)
    expect(result.errorCount).toBe(1)
  })

  it('sets List-Unsubscribe headers on each email', async () => {
    await sendDigestBatch(mockPayload as never, 1, '2026-W20', makeRecipients(1), SNAPSHOT)
    const call = mockResendSend.mock.calls[0]?.[0] as
      | { headers: Record<string, string>; tags: { name: string; value: string }[] }
      | undefined
    // Email is URL-encoded in the header
    expect(call?.headers['List-Unsubscribe']).toContain('user1%40test.com')
    expect(call?.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
  })

  it('tags each email with campaign and weekISO', async () => {
    await sendDigestBatch(mockPayload as never, 1, '2026-W20', makeRecipients(1), SNAPSHOT)
    const call = mockResendSend.mock.calls[0]?.[0] as
      | { headers: Record<string, string>; tags: { name: string; value: string }[] }
      | undefined
    expect(call?.tags).toContainEqual({ name: 'campaign', value: 'digest-week' })
    expect(call?.tags).toContainEqual({ name: 'weekISO', value: '2026-W20' })
  })

  it('stores a DigestDelivery record for each successful send', async () => {
    await sendDigestBatch(mockPayload as never, 1, '2026-W20', makeRecipients(2), SNAPSHOT)
    expect(mockPayloadCreate).toHaveBeenCalledTimes(2)
    const firstCall = mockPayloadCreate.mock.calls[0]?.[0] as
      | { collection: string; data: Record<string, unknown> }
      | undefined
    expect(firstCall?.collection).toBe('digest-deliveries')
    expect(firstCall?.data).toMatchObject({ run: 1, status: 'sent' })
  })
})
