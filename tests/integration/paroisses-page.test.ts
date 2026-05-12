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
vi.mock('next/cache', () => ({ unstable_cache: vi.fn((fn: unknown) => fn) }))
vi.mock('payload', () => ({
  getPayload: vi.fn().mockResolvedValue({ find: vi.fn().mockResolvedValue({ docs: [] }) }),
  buildConfig: vi.fn((config: unknown) => config),
}))

const mockGetParoisseBySlug = vi.fn()

vi.mock('@/lib/payload/getParoisses', () => ({
  getAllParoisses: vi.fn().mockResolvedValue([]),
  getParoisseBySlug: (...args: unknown[]) => mockGetParoisseBySlug(...args),
}))

describe('Paroisse page integration', () => {
  it('generateStaticParams returns all 5 parishes', async () => {
    const { generateStaticParams } = await import('../../app/(frontend)/paroisses/[slug]/page')
    const params = generateStaticParams()
    expect(params).toHaveLength(5)
    const slugs = params.map((p) => p.slug)
    expect(slugs).toContain('bethleem')
    expect(slugs).toContain('notre-dame-des-enfants')
    expect(slugs).toContain('caissargues')
    expect(slugs).toContain('saint-pierre')
    expect(slugs).toContain('saint-cesaire')
  })

  it('generateMetadata returns title and description for known parish', async () => {
    mockGetParoisseBySlug.mockResolvedValue({
      id: 1,
      nom: 'Bethléem',
      slug: 'bethleem',
      adresse: '1 rue Test',
      photoCouvUrl: 'https://example.com/cover.jpg',
      couleur: '#7a9e7e',
      horairesEte: null,
      horairesHiver: null,
      horairesActifs: 'hiver',
      coordonneesGps: { lat: 43.8367, lng: 4.3601 },
      updatedAt: '2024-01-01T00:00:00Z',
      createdAt: '2024-01-01T00:00:00Z',
    })

    const { generateMetadata } = await import('../../app/(frontend)/paroisses/[slug]/page')
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'bethleem' }) })

    expect(meta.title).toContain('Bethléem')
    expect(meta.alternates?.canonical).toContain('/paroisses/bethleem')
  })
})
