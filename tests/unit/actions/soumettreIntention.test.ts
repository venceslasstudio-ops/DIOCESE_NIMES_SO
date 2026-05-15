import { describe, it, expect, vi, beforeEach } from 'vitest'
import { soumettreIntention } from '@/app/actions/soumettreIntention'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import type { BasePayload } from 'payload'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

let mockIp = '127.0.0.1'

vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn().mockResolvedValue({ allowed: true }),
}))

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue({
    get: vi.fn().mockImplementation((key: string) => {
      if (key === 'x-forwarded-for') return mockIp
      return null
    }),
  }),
}))

describe('soumettreIntention', () => {
  const mockCreate = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    mockIp = `192.168.1.${String(Math.floor(Math.random() * 255))}`

    vi.mocked(getPayload).mockResolvedValue({
      create: mockCreate,
    } as unknown as BasePayload)
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 2,
    })
  })

  it('fails if validation fails', async () => {
    const result = await soumettreIntention({ texte: 'abc', anonyme: true })
    expect(result.success).toBe(false)
    expect(result.error).toMatch(/L'intention est requise/i)
    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('fails if anonyme is false but prenom is empty', async () => {
    const result = await soumettreIntention({ texte: 'Prière valide', anonyme: false, prenom: '' })
    expect(result.success).toBe(false)
    expect(result.error).toMatch(/Le prénom est requis/i)
    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('succeeds and creates an intention when valid (anonyme)', async () => {
    const result = await soumettreIntention({ texte: 'Prière pour tous', anonyme: true })
    expect(result.success).toBe(true)
    expect(mockCreate).toHaveBeenCalledWith({
      collection: 'intentions-priere',
      data: {
        texte: 'Prière pour tous',
        anonyme: true,
        prenom: null,
        statut: 'pending',
      },
    })
  })

  it('succeeds and creates an intention when valid (with prenom)', async () => {
    const result = await soumettreIntention({
      texte: 'Prière pour tous',
      anonyme: false,
      prenom: 'Paul',
    })
    expect(result.success).toBe(true)
    expect(mockCreate).toHaveBeenCalledWith({
      collection: 'intentions-priere',
      data: {
        texte: 'Prière pour tous',
        anonyme: false,
        prenom: 'Paul',
        statut: 'pending',
      },
    })
  })

  it('enforces rate limit of 3 submissions per IP', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValueOnce({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 2,
    })
    vi.mocked(checkKVRateLimit).mockResolvedValueOnce({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 1,
    })
    vi.mocked(checkKVRateLimit).mockResolvedValueOnce({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 0,
    })
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 100,
      remaining: 0,
    })

    // Call 3 times
    for (let i = 0; i < 3; i++) {
      const res = await soumettreIntention({ texte: `Prière ${String(i)}`, anonyme: true })
      expect(res.success).toBe(true)
    }

    // 4th call should fail
    const res4 = await soumettreIntention({ texte: 'Prière 4', anonyme: true })
    expect(res4.success).toBe(false)
    expect(res4.error).toMatch(/limite de 3 intentions/i)
  })
})
