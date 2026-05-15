import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { checkAndIncrementResendQuota } from '@/lib/email/resend-quota'

const mockKV = {
  get: vi.fn(),
  put: vi.fn(),
}

vi.mock('@cloudflare/next-on-pages', () => ({
  getRequestContext: vi.fn(() => ({ env: { RATE_LIMIT_KV: mockKV } }) as never),
}))

// Simule le plan "free" (limite = 95) pour ces tests, afin de préserver
// la sémantique des cas-limites historiques (94 ok, 95 bloqué).
vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({ RESEND_PLAN: 'free' })),
}))

describe('checkAndIncrementResendQuota', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('retourne true si le compteur est < 95 (plan free)', async () => {
    mockKV.get.mockResolvedValue('94')
    mockKV.put.mockResolvedValue(undefined)

    const result = await checkAndIncrementResendQuota()
    expect(result).toBe(true)
    expect(mockKV.put).toHaveBeenCalledWith(
      expect.stringContaining('resend:daily:count:'),
      '95',
      expect.objectContaining({ expirationTtl: 25 * 3600 }),
    )
  })

  it('retourne false si le compteur est >= 95 (plan free)', async () => {
    mockKV.get.mockResolvedValue('95')

    const result = await checkAndIncrementResendQuota()
    expect(result).toBe(false)
    expect(mockKV.put).not.toHaveBeenCalled()
  })

  it('retourne false si le compteur est >= 47 (plan trial)', async () => {
    const { getEnv } = await import('@/lib/env')
    vi.mocked(getEnv).mockReturnValueOnce({ RESEND_PLAN: 'trial' } as ReturnType<typeof getEnv>)
    mockKV.get.mockResolvedValue('47')

    const result = await checkAndIncrementResendQuota()
    expect(result).toBe(false)
    expect(mockKV.put).not.toHaveBeenCalled()
  })

  it('retourne true si le compteur est < 47 (plan trial)', async () => {
    const { getEnv } = await import('@/lib/env')
    vi.mocked(getEnv).mockReturnValueOnce({ RESEND_PLAN: 'trial' } as ReturnType<typeof getEnv>)
    mockKV.get.mockResolvedValue('46')
    mockKV.put.mockResolvedValue(undefined)

    const result = await checkAndIncrementResendQuota()
    expect(result).toBe(true)
  })

  it('retourne true si KV est indisponible (dev/test)', async () => {
    vi.mocked(await import('@cloudflare/next-on-pages')).getRequestContext.mockImplementation(
      () => {
        throw new Error('No CF context')
      },
    )

    const result = await checkAndIncrementResendQuota()
    expect(result).toBe(true)

    // Restore for other tests
    vi.mocked(await import('@cloudflare/next-on-pages')).getRequestContext.mockImplementation(
      () => ({ env: { RATE_LIMIT_KV: mockKV } }) as never,
    )
  })
})
