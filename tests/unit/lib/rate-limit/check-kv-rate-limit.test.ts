import { describe, it, expect, vi, beforeEach } from 'vitest'

// Le store KV est mocké : on teste la logique de fenêtre fixe, pas le réseau.
vi.mock('@/lib/kv/store', () => ({
  isKvConfigured: vi.fn(() => true),
  kvIncrWithTtl: vi.fn(),
}))

import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { isKvConfigured, kvIncrWithTtl } from '@/lib/kv/store'

const mockIsConfigured = vi.mocked(isKvConfigured)
const mockIncr = vi.mocked(kvIncrWithTtl)

describe('checkKVRateLimit', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsConfigured.mockReturnValue(true)
  })

  it('fail-open quand le store KV n’est pas configuré (dev / non provisionné)', async () => {
    mockIsConfigured.mockReturnValue(false)
    const r = await checkKVRateLimit('1.2.3.4', 5, 3600)
    expect(r.allowed).toBe(true)
    expect(r.remaining).toBe(5)
    expect(mockIncr).not.toHaveBeenCalled()
  })

  it('autorise tant que le compteur reste sous la limite', async () => {
    mockIncr.mockResolvedValueOnce(1)
    const r = await checkKVRateLimit('1.2.3.4', 3, 3600)
    expect(r.allowed).toBe(true)
    expect(r.remaining).toBe(2)
  })

  it('autorise pile à la limite (Nᵉ requête, limite N)', async () => {
    mockIncr.mockResolvedValueOnce(3)
    const r = await checkKVRateLimit('1.2.3.4', 3, 3600)
    expect(r.allowed).toBe(true)
    expect(r.remaining).toBe(0)
  })

  it('bloque (429 + Retry-After) au dépassement', async () => {
    mockIncr.mockResolvedValueOnce(4) // limite 3, 4ᵉ requête
    const r = await checkKVRateLimit('1.2.3.4', 3, 3600)
    expect(r.allowed).toBe(false)
    expect(r.remaining).toBe(0)
    expect(r.retryAfterSeconds).toBeGreaterThan(0)
  })

  it('fail-open si le store tombe en panne (incr renvoie null)', async () => {
    mockIncr.mockResolvedValueOnce(null)
    const r = await checkKVRateLimit('1.2.3.4', 3, 3600)
    expect(r.allowed).toBe(true)
    expect(r.remaining).toBe(3)
  })

  it('namespace les clés par prefix + fenêtre et pose un TTL = 2× la fenêtre', async () => {
    mockIncr.mockResolvedValueOnce(1)
    await checkKVRateLimit('user-42', 5, 60, 'signalement')
    expect(mockIncr).toHaveBeenCalledWith(expect.stringMatching(/^signalement:user-42:\d+$/), 120)
  })
})
