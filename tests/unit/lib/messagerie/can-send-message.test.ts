import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    DATABASE_URL: 'postgres://test',
    PAYLOAD_SECRET: 'test-secret-32-chars-long-minimum',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    NODE_ENV: 'test',
  }),
}))

vi.mock('payload', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...(actual as object),
    getPayload: vi.fn(),
  }
})

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}))

import { canSendMessage } from '@/lib/messagerie/can-send-message'
import { getPayload } from 'payload'
import { invalidateBlockCache } from '@/lib/blocked/is-blocked'

describe('canSendMessage', () => {
  let findMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    findMock = vi.fn().mockResolvedValue({ docs: [] })
    vi.mocked(getPayload).mockResolvedValue({ find: findMock } as unknown as Awaited<
      ReturnType<typeof getPayload>
    >)
    invalidateBlockCache(1, 2)
    invalidateBlockCache(2, 1)
  })

  const fromBase = { id: 1, role: 'utilisateur' as const, verifie: true, paroisse: 10 }
  const toBase = { id: 2, role: 'utilisateur' as const, paroisse: 10 }

  it('returns ok=true for verified same-paroisse user (default paroisse)', async () => {
    const result = await canSendMessage(fromBase, toBase)
    expect(result.ok).toBe(true)
  })

  it('returns ok=false for self-message', async () => {
    const result = await canSendMessage(fromBase, { ...fromBase })
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('self-message')
  })

  it('returns ok=true for super-admin regardless of prefs', async () => {
    const fromAdmin = { id: 3, role: 'super-admin' as const, verifie: false, paroisse: 99 }
    const toPrivate = {
      id: 2,
      role: 'utilisateur' as const,
      paroisse: 10,
      privacyPrefs: { messageFromWhom: 'nobody' as const },
    }
    const result = await canSendMessage(fromAdmin, toPrivate)
    expect(result.ok).toBe(true)
  })

  it('returns ok=true for moderateur regardless of prefs', async () => {
    const fromModo = { id: 3, role: 'moderateur' as const, verifie: false, paroisse: 99 }
    const toPrivate = {
      id: 2,
      role: 'utilisateur' as const,
      paroisse: 10,
      privacyPrefs: { messageFromWhom: 'nobody' as const },
    }
    const result = await canSendMessage(fromModo, toPrivate)
    expect(result.ok).toBe(true)
  })

  it('returns ok=false when to.messageFromWhom=nobody', async () => {
    const to = { ...toBase, privacyPrefs: { messageFromWhom: 'nobody' as const } }
    const result = await canSendMessage(fromBase, to)
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('nobody')
  })

  it('returns ok=false when to.messageFromWhom=paroisse and from different paroisse', async () => {
    const from = { ...fromBase, paroisse: 20 }
    const to = { ...toBase, privacyPrefs: { messageFromWhom: 'paroisse' as const } }
    const result = await canSendMessage(from, to)
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('different-paroisse')
  })

  it('returns ok=false when to.messageFromWhom=verifies and from not verified', async () => {
    const from = { ...fromBase, verifie: false }
    const to = { ...toBase, privacyPrefs: { messageFromWhom: 'verifies' as const } }
    const result = await canSendMessage(from, to)
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('not-verified')
  })

  it('returns ok=true when to.messageFromWhom=verifies and from verified', async () => {
    const to = { ...toBase, privacyPrefs: { messageFromWhom: 'verifies' as const } }
    const result = await canSendMessage(fromBase, to)
    expect(result.ok).toBe(true)
  })

  it('returns ok=false when blocked (symmetry)', async () => {
    findMock.mockResolvedValue({ docs: [{ id: 1 }] })
    const result = await canSendMessage(fromBase, toBase)
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('blocked')
  })

  it('returns ok=false when not verified for paroisse messaging', async () => {
    const from = { ...fromBase, verifie: false }
    const to = { ...toBase, privacyPrefs: { messageFromWhom: 'paroisse' as const } }
    const result = await canSendMessage(from, to)
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('not-verified')
  })
})
