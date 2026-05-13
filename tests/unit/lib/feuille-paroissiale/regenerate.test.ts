import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Payload } from 'payload'

import { regenerateFeuille, InvalidParoisseError } from '@/lib/feuille-paroissiale/regenerate'

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
}))

vi.mock('@/lib/storage/supabase', () => ({
  uploadToSupabaseStorage: vi.fn(async () => ({ ok: true, storageKey: 'test-key' })),
}))

vi.mock('@/lib/cdn/purge-cloudflare', () => ({
  purgeCloudflareCache: vi.fn(async () => ({ success: true, purgedCount: 2 })),
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    NEXT_PUBLIC_SITE_URL: 'https://test.example.com',
    S3_BUCKET_FEUILLES: 'feuilles-paroissiales',
    SUPABASE_URL: 'https://test.supabase.co',
    SUPABASE_SECRET_KEY: 'test-secret',
  })),
}))

vi.mock('@/lib/feuille-paroissiale/generate-pdf', () => ({
  generateFeuillePdf: vi.fn(async () => ({
    buffer: Buffer.from('fake-pdf'),
    contentHash: 'abc123',
    byteSize: 8,
    generatedAt: new Date(),
    weekStart: new Date('2024-01-08T00:00:00Z'),
    weekEnd: new Date('2024-01-14T23:59:59Z'),
    paroisseSlug: 'bethleem',
    sections: {
      horaires: 1,
      annonces: 2,
      evenements: 3,
      intentions: 4,
      vieParoisse: 5,
      lecturesDimanche: true,
    },
  })),
  PAROISSE_SLUGS: [
    'bethleem',
    'notre-dame-des-enfants',
    'caissargues',
    'saint-pierre',
    'saint-cesaire',
  ],
}))

function makePayload(overrides?: {
  find?: unknown[]
  findByID?: unknown
  paroisseId?: number
}): Payload {
  const feuilleDocs = overrides?.find ?? []
  const paroisseId = overrides?.paroisseId ?? 99
  return {
    find: vi.fn(async ({ collection }: { collection: string }) => {
      if (collection === 'paroisses') {
        return { docs: [{ id: paroisseId, slug: 'bethleem' }] }
      }
      return { docs: feuilleDocs }
    }),
    findByID: vi.fn(async () => overrides?.findByID ?? {}),
    create: vi.fn(async () => ({ id: 1 })),
    update: vi.fn(async () => ({ id: 1 })),
  } as unknown as Payload
}

describe('regenerateFeuille', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('throws InvalidParoisseError for unknown slug', async () => {
    const payload = makePayload()
    await expect(
      regenerateFeuille({
        paroisseSlug: 'unknown-parish',
        weekStart: new Date('2024-01-08T00:00:00Z'),
        triggerSource: 'annonce',
        payload,
      }),
    ).rejects.toThrow(InvalidParoisseError)
  })

  it('creates a new record when none exists', async () => {
    const payload = makePayload({ find: [] })
    const result = await regenerateFeuille({
      paroisseSlug: 'bethleem',
      weekStart: new Date('2024-01-08T00:00:00Z'),
      triggerSource: 'annonce',
      payload,
    })

    expect(result.skipped).toBe(false)
    expect(result.version).toBe(1)
    expect(result.storageKey).toBe('feuilles/bethleem/2024-W02.pdf')
    expect(payload.update).not.toHaveBeenCalled()
  })

  it('skips when contentHash is identical and force=false', async () => {
    const payload = makePayload({
      find: [
        {
          id: 42,
          version: 3,
          contentHash: 'abc123',
        },
      ],
    })
    const result = await regenerateFeuille({
      paroisseSlug: 'bethleem',
      weekStart: new Date('2024-01-08T00:00:00Z'),
      triggerSource: 'annonce',
      payload,
    })

    expect(result.skipped).toBe(true)
    expect(result.version).toBe(3)
    expect(payload.update).not.toHaveBeenCalled()
    expect(payload.create).not.toHaveBeenCalled()
  })

  it('updates record when contentHash differs', async () => {
    const payload = makePayload({
      find: [
        {
          id: 42,
          version: 3,
          contentHash: 'oldhash',
        },
      ],
    })
    const result = await regenerateFeuille({
      paroisseSlug: 'bethleem',
      weekStart: new Date('2024-01-08T00:00:00Z'),
      triggerSource: 'annonce',
      payload,
    })

    expect(result.skipped).toBe(false)
    expect(result.version).toBe(4)
    expect(payload.update).toHaveBeenCalledTimes(1)
  })

  it('forces regeneration even with identical hash when force=true', async () => {
    const payload = makePayload({
      find: [
        {
          id: 42,
          version: 3,
          contentHash: 'abc123',
        },
      ],
    })
    const result = await regenerateFeuille({
      paroisseSlug: 'bethleem',
      weekStart: new Date('2024-01-08T00:00:00Z'),
      triggerSource: 'manual',
      payload,
      force: true,
    })

    expect(result.skipped).toBe(false)
    expect(result.version).toBe(4)
    expect(payload.update).toHaveBeenCalledTimes(1)
  })

  it('serializes concurrent calls via shared promise (only 1 create/update)', async () => {
    const payload = makePayload({ find: [] })

    const { generateFeuillePdf } = await import('@/lib/feuille-paroissiale/generate-pdf')
    const genMock = vi.mocked(generateFeuillePdf)
    let callCount = 0
    genMock.mockImplementation(async () => {
      callCount++
      await new Promise((r) => setTimeout(r, 50))
      return {
        buffer: Buffer.from('fake-pdf'),
        contentHash: 'abc123',
        byteSize: 8,
        generatedAt: new Date(),
        weekStart: new Date('2024-01-08T00:00:00Z'),
        weekEnd: new Date('2024-01-14T23:59:59Z'),
        paroisseSlug: 'bethleem',
        sections: {
          horaires: 1,
          annonces: 0,
          evenements: 0,
          intentions: 0,
          vieParoisse: 0,
          lecturesDimanche: false,
        },
      }
    })

    const promises = Array.from({ length: 5 }, () =>
      regenerateFeuille({
        paroisseSlug: 'bethleem',
        weekStart: new Date('2024-01-08T00:00:00Z'),
        triggerSource: 'annonce',
        payload,
      }),
    )

    const results = await Promise.all(promises)

    // Only 1 PDF generation should occur
    expect(callCount).toBe(1)
    // All 5 callers should get the same result
    expect(results.every((r) => r.version === 1)).toBe(true)
    expect(results.every((r) => !r.skipped)).toBe(true)
    // 1 feuille create + 1 audit-log create = 2 total
    expect(payload.create).toHaveBeenCalledTimes(2)
  })

  it('writes audit log on successful regeneration', async () => {
    const payload = makePayload({ find: [] })
    await regenerateFeuille({
      paroisseSlug: 'bethleem',
      weekStart: new Date('2024-01-08T00:00:00Z'),
      triggerSource: 'manual',
      actor: 'user-123',
      payload,
    })

    expect(payload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'audit-logs',
        data: expect.objectContaining({
          userId: 'user-123',
          action: 'feuille.regenerated',
        }),
        overrideAccess: true,
      }),
    )
  })

  it('does not write audit log when skipped', async () => {
    const payload = makePayload({
      find: [
        {
          id: 42,
          version: 3,
          contentHash: 'abc123',
        },
      ],
    })
    await regenerateFeuille({
      paroisseSlug: 'bethleem',
      weekStart: new Date('2024-01-08T00:00:00Z'),
      triggerSource: 'annonce',
      payload,
    })

    expect(payload.create).not.toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'audit-logs',
      }),
    )
  })
})
