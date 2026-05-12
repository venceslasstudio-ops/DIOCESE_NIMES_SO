import { describe, it, expect, vi } from 'vitest'
import { canRequestVerification } from '@/lib/verification/can-request'

function makePayload(mocks: {
  user?: { verifie?: boolean } | null
  pending?: { status: string }[]
  history?: { status: string; decidedAt?: string; createdAt?: string }[]
}) {
  return {
    find: vi.fn().mockImplementation((opts: any) => {
      if (opts.collection === 'utilisateurs') {
        return { docs: mocks.user ? [mocks.user] : [] }
      }
      if (opts.collection === 'verification-requests') {
        const where = opts.where as any
        if (where?.and) {
          const statusIn = where.and[1]?.status?.in as string[] | undefined
          if (statusIn?.includes('en_attente')) {
            return { docs: mocks.pending ?? [] }
          }
          if (statusIn?.includes('refuse')) {
            return { docs: mocks.history ?? [] }
          }
        }
        return { docs: mocks.history ?? [] }
      }
      return { docs: [] }
    }),
  } as any
}

describe('canRequestVerification', () => {
  it('already-verified → not allowed', async () => {
    const payload = makePayload({ user: { verifie: true } })
    const res = await canRequestVerification(1, payload)
    expect(res.allowed).toBe(false)
    expect(res.reason).toBe('already-verified')
  })

  it('pending request → not allowed', async () => {
    const payload = makePayload({
      user: { verifie: false },
      pending: [{ status: 'en_attente' }],
    })
    const res = await canRequestVerification(1, payload)
    expect(res.allowed).toBe(false)
    expect(res.reason).toBe('pending-request')
  })

  it('cooldown 48h after reject → not allowed', async () => {
    const decidedAt = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString() // 12h ago
    const payload = makePayload({
      user: { verifie: false },
      history: [{ status: 'refuse', decidedAt }],
    })
    const res = await canRequestVerification(1, payload)
    expect(res.allowed).toBe(false)
    expect(res.reason).toBe('cooldown-48h')
    expect(res.cooldownHoursRemaining).toBeGreaterThan(0)
    expect(res.cooldownHoursRemaining).toBeLessThanOrEqual(48)
  })

  it('cooldown expired after 48h → allowed', async () => {
    const decidedAt = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString() // 72h ago
    const payload = makePayload({
      user: { verifie: false },
      history: [{ status: 'refuse', decidedAt }],
    })
    const res = await canRequestVerification(1, payload)
    expect(res.allowed).toBe(true)
  })

  it('cooldown 14d after 2 consecutive rejects → not allowed', async () => {
    const decidedAt = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() // 3d ago
    const payload = makePayload({
      user: { verifie: false },
      history: [
        { status: 'refuse', decidedAt },
        { status: 'refuse', decidedAt },
      ],
    })
    const res = await canRequestVerification(1, payload)
    expect(res.allowed).toBe(false)
    expect(res.reason).toBe('cooldown-14d')
  })

  it('blocked after 5 cumulative rejects → not allowed', async () => {
    const payload = makePayload({
      user: { verifie: false },
      history: [
        {
          status: 'refuse',
          decidedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          status: 'refuse',
          decidedAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          status: 'refuse',
          decidedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          status: 'refuse',
          decidedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          status: 'refuse',
          decidedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        },
      ],
    })
    const res = await canRequestVerification(1, payload)
    expect(res.allowed).toBe(false)
    expect(res.reason).toBe('blocked-5-refus')
  })

  it('no history → allowed', async () => {
    const payload = makePayload({ user: { verifie: false } })
    const res = await canRequestVerification(1, payload)
    expect(res.allowed).toBe(true)
  })
})
