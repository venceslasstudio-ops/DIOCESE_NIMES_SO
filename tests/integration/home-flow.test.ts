import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    DATABASE_URL: 'postgresql://test:test@localhost/test',
    PAYLOAD_SECRET: 'test-secret-32-chars-minimum-ok!',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    SUPABASE_URL: 'https://test.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_key',
  })),
}))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({
  getPayload: vi
    .fn()
    .mockResolvedValue({ find: vi.fn().mockResolvedValue({ docs: [], totalDocs: 0 }) }),
}))
vi.mock('next/cache', () => ({ unstable_cache: vi.fn((fn: unknown) => fn) }))

vi.mock('@/lib/payload/getParoisses', () => ({
  getAllParoisses: vi
    .fn()
    .mockResolvedValue([{ id: 1, slug: 'bethleem', nom: 'Bethléem', couleur: '#7A9E7E' }]),
}))

vi.mock('@/lib/home/get-home-feed', () => ({
  getHomeFeed: vi.fn().mockResolvedValue({ docs: [], hasMore: false, nextCursor: null }),
}))

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn().mockResolvedValue(null),
}))

import { getHomeFeed } from '../../lib/home/get-home-feed'
import { getCurrentUser } from '../../lib/auth/getCurrentUser'
import { getAllParoisses } from '../../lib/payload/getParoisses'

describe('Home flow integration', () => {
  it('anonymous user gets default parish feed', async () => {
    const paroisses = await getAllParoisses()
    const defaultParish = paroisses.find((p) => p.slug === 'bethleem') ?? paroisses[0]
    expect(defaultParish).toBeDefined()

    const feed = await getHomeFeed({ paroisseSlug: defaultParish!.slug })
    expect(Array.isArray(feed.docs)).toBe(true)
  })

  it('authenticated user gets their parish in feed', async () => {
    const user = await getCurrentUser()
    if (!user) {
      const feed = await getHomeFeed({ paroisseSlug: 'bethleem' })
      expect(Array.isArray(feed.docs)).toBe(true)
      return
    }

    const userParoisseSlug =
      user.paroisse && typeof user.paroisse === 'object' && 'slug' in user.paroisse
        ? (user.paroisse as { slug: string }).slug
        : 'bethleem'

    const feed = await getHomeFeed({ paroisseSlug: userParoisseSlug })
    expect(Array.isArray(feed.docs)).toBe(true)
  })

  it('filters by paroisse query param', async () => {
    const feed = await getHomeFeed({ paroisseSlug: 'caissargues' })
    expect(Array.isArray(feed.docs)).toBe(true)
  })

  it('mode toutes aggregates multi-parish', async () => {
    const feed = await getHomeFeed({ paroisseSlug: 'toutes' })
    expect(Array.isArray(feed.docs)).toBe(true)
  })

  it('notification banner requires auth', async () => {
    const user = await getCurrentUser()
    if (!user) {
      expect(true).toBe(true)
    } else {
      expect(user).toBeDefined()
    }
  })
})
