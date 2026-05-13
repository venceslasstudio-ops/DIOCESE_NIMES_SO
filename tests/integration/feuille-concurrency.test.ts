/**
 * Story 8.2 — Concurrence : 5 régénérations parallèles → 1 effet net
 *
 * Vérifie que le lock applicatif dans regenerate.ts garantit qu'une rafale
 * de N appels parallèles pour (slug, week) ne produit qu'un seul upload
 * Supabase et un seul enregistrement dans la collection FeuillesParoissiales.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Payload } from 'payload'

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
}))

const uploadMock = vi.fn(async () => ({
  ok: true as const,
  storageKey: 'feuilles/bethleem/2024-W02.pdf',
}))

vi.mock('@/lib/storage/supabase', () => ({
  uploadToSupabaseStorage: uploadMock,
}))

vi.mock('@/lib/cdn/purge-cloudflare', () => ({
  purgeCloudflareCache: vi.fn(async () => ({ success: true, purgedCount: 2 })),
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    NEXT_PUBLIC_SITE_URL: 'https://test.example.com',
    SUPABASE_URL: 'https://test.supabase.co',
    SUPABASE_SECRET_KEY: 'test-secret',
  })),
}))

let generateCallCount = 0

vi.mock('@/lib/feuille-paroissiale/generate-pdf', () => ({
  generateFeuillePdf: vi.fn(async () => {
    generateCallCount++
    await new Promise((r) => setTimeout(r, 30))
    return {
      buffer: Buffer.from('fake-pdf-content'),
      contentHash: 'hash-' + Math.random().toString(36).slice(2, 6),
      byteSize: 16,
      generatedAt: new Date(),
      weekStart: new Date('2024-01-08T00:00:00Z'),
      weekEnd: new Date('2024-01-14T23:59:59Z'),
      paroisseSlug: 'bethleem',
      sections: {
        horaires: 2,
        annonces: 1,
        evenements: 1,
        intentions: 1,
        vieParoisse: 0,
        lecturesDimanche: false,
      },
    }
  }),
  PAROISSE_SLUGS: [
    'bethleem',
    'notre-dame-des-enfants',
    'caissargues',
    'saint-pierre',
    'saint-cesaire',
  ],
}))

function makeSharedPayload(): Payload & {
  _createCalls: number
  _updateCalls: number
} {
  let feuilleDocs: { id: number; version: number; contentHash: string }[] = []
  let createCalls = 0
  let updateCalls = 0

  const payload = {
    get _createCalls() {
      return createCalls
    },
    get _updateCalls() {
      return updateCalls
    },
    find: vi.fn(async ({ collection }: { collection: string }) => {
      if (collection === 'paroisses') {
        return { docs: [{ id: 99, slug: 'bethleem' }] }
      }
      return { docs: [...feuilleDocs] }
    }),
    findByID: vi.fn(async () => ({})),
    create: vi.fn(async (args: { collection: string; data: Record<string, unknown> }) => {
      if (args.collection === 'feuilles-paroissiales') {
        createCalls++
        const doc = { id: createCalls, version: 1, contentHash: String(args.data.contentHash) }
        feuilleDocs = [doc]
        return doc
      }
      // audit-logs
      return { id: createCalls + 100 }
    }),
    update: vi.fn(async (args: { collection: string; data: Record<string, unknown> }) => {
      if (args.collection === 'feuilles-paroissiales') {
        updateCalls++
        if (feuilleDocs[0]) {
          feuilleDocs[0].version = Number(args.data.version)
          feuilleDocs[0].contentHash = String(args.data.contentHash)
        }
        return feuilleDocs[0]
      }
      return {}
    }),
  } as unknown as Payload & { _createCalls: number; _updateCalls: number }

  return payload
}

describe('regenerateFeuille — concurrence', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    generateCallCount = 0
    // Réinitialise le module pour effacer le Map de locks entre tests
    await vi.resetModules()
  })

  it('5 appels parallèles → 1 seul upload Supabase, 1 seul enregistrement créé', async () => {
    const { regenerateFeuille } = await import('@/lib/feuille-paroissiale/regenerate')
    const payload = makeSharedPayload()

    const weekStart = new Date('2024-01-08T00:00:00Z')

    const calls = Array.from({ length: 5 }, () =>
      regenerateFeuille({
        paroisseSlug: 'bethleem',
        weekStart,
        triggerSource: 'annonce',
        payload,
      }),
    )

    const results = await Promise.all(calls)

    // 1 seul appel à generateFeuillePdf (le lock partage la même promise)
    expect(generateCallCount).toBe(1)

    // 1 seul upload Supabase
    expect(uploadMock).toHaveBeenCalledTimes(1)

    // 1 seul document créé dans feuilles-paroissiales
    expect(payload._createCalls).toBe(1)

    // Tous les appelants obtiennent le même résultat
    const versions = results.map((r) => r.version)
    expect(new Set(versions).size).toBe(1)

    // Aucun n'est skipped (c'est le premier)
    expect(results.every((r) => !r.skipped)).toBe(true)
  })

  it('appels séquentiels sur la même semaine : version++ à chaque fois', async () => {
    const { regenerateFeuille } = await import('@/lib/feuille-paroissiale/regenerate')
    const { generateFeuillePdf } = await import('@/lib/feuille-paroissiale/generate-pdf')

    // Chaque appel retourne un hash différent → pas de skip
    let callIndex = 0
    vi.mocked(generateFeuillePdf).mockImplementation(async () => {
      callIndex++
      return {
        buffer: Buffer.from('pdf-' + callIndex),
        contentHash: 'hash-seq-' + callIndex,
        byteSize: 10 + callIndex,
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

    const payload = makeSharedPayload()
    const weekStart = new Date('2024-01-08T00:00:00Z')

    const r1 = await regenerateFeuille({
      paroisseSlug: 'bethleem',
      weekStart,
      triggerSource: 'annonce',
      payload,
    })
    expect(r1.version).toBe(1)
    expect(r1.skipped).toBe(false)

    const r2 = await regenerateFeuille({
      paroisseSlug: 'bethleem',
      weekStart,
      triggerSource: 'horaire',
      payload,
    })
    expect(r2.version).toBe(2)
    expect(r2.skipped).toBe(false)

    expect(payload._createCalls).toBe(1)
    expect(payload._updateCalls).toBe(1)
    expect(uploadMock).toHaveBeenCalledTimes(2)
  })

  it('paroisses différentes : les locks sont indépendants', async () => {
    const { regenerateFeuille } = await import('@/lib/feuille-paroissiale/regenerate')
    const { generateFeuillePdf } = await import('@/lib/feuille-paroissiale/generate-pdf')

    const generateCounts: Record<string, number> = {}
    vi.mocked(generateFeuillePdf).mockImplementation(
      async (opts: { paroisseSlug: string; weekStart: Date; payload: Payload }) => {
        generateCounts[opts.paroisseSlug] = (generateCounts[opts.paroisseSlug] ?? 0) + 1
        await new Promise((r) => setTimeout(r, 20))
        return {
          buffer: Buffer.from('pdf-' + opts.paroisseSlug),
          contentHash: 'hash-' + opts.paroisseSlug,
          byteSize: 12,
          generatedAt: new Date(),
          weekStart: opts.weekStart,
          weekEnd: new Date('2024-01-14T23:59:59Z'),
          paroisseSlug: opts.paroisseSlug,
          sections: {
            horaires: 1,
            annonces: 0,
            evenements: 0,
            intentions: 0,
            vieParoisse: 0,
            lecturesDimanche: false,
          },
        }
      },
    )

    const PAROISSE_SLUGS = [
      'bethleem',
      'notre-dame-des-enfants',
      'caissargues',
      'saint-pierre',
      'saint-cesaire',
    ]

    const payload = makeSharedPayload()
    const weekStart = new Date('2024-01-08T00:00:00Z')

    // 3 appels par paroisse en parallèle
    const allCalls = PAROISSE_SLUGS.flatMap((slug) =>
      Array.from({ length: 3 }, () =>
        regenerateFeuille({
          paroisseSlug: slug,
          weekStart,
          triggerSource: 'cron-fallback',
          payload,
        }),
      ),
    )

    await Promise.all(allCalls)

    // Chaque paroisse doit avoir généré exactement 1 PDF
    for (const slug of PAROISSE_SLUGS) {
      expect(generateCounts[slug], `${slug} should have generated exactly once`).toBe(1)
    }

    // 5 uploads au total (1 par paroisse)
    expect(uploadMock).toHaveBeenCalledTimes(5)
  })
})
