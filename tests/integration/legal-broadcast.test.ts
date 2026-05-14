import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('payload', () => ({ getPayload: vi.fn() }))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('@/lib/email/resend', () => ({ getResendClient: vi.fn() }))
vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))
vi.mock('@react-email/render', () => ({ render: vi.fn().mockResolvedValue('<html>test</html>') }))

import { getPayload } from 'payload'
import { getResendClient } from '@/lib/email/resend'
import { POST } from '@/app/api/cron/legal-broadcast/route'

describe('/api/cron/legal-broadcast', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns no-pending when broadcast flag is false', async () => {
    vi.mocked(getPayload).mockResolvedValue({
      findGlobal: vi.fn().mockResolvedValue({ pendingBroadcast: false }),
    } as any)

    const res = await POST(new Request('http://localhost', { method: 'POST' }))
    const json = await res.json()
    expect(json).toEqual({ ok: true, reason: 'no-pending-broadcast' })
  })

  it('sends emails and completes broadcast', async () => {
    const sendMock = vi.fn().mockResolvedValue({ data: { id: 'email-1' }, error: null })
    vi.mocked(getResendClient).mockReturnValue({ emails: { send: sendMock } } as any)

    vi.mocked(getPayload).mockResolvedValue({
      findGlobal: vi.fn().mockResolvedValue({
        pendingBroadcast: true,
        affectedDocs: [{ doc: 'cgu' }],
        targetVersion: '2.0.0',
      }),
      find: vi.fn().mockResolvedValue({
        docs: [
          { email: 'user1@test.com', nom: 'User 1' },
          { email: 'user2@test.com', nom: 'User 2' },
        ],
      }),
      updateGlobal: vi.fn().mockResolvedValue({}),
    } as any)

    const req = new Request('http://localhost', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.CRON_INTERNAL_TOKEN ?? ''}` },
    })

    const res = await POST(req)
    const json = (await res.json()) as { ok: boolean; totalSent: number }
    expect(json.ok).toBe(true)
    expect(json.totalSent).toBe(2)
    expect(sendMock).toHaveBeenCalledTimes(2)
  })
})
