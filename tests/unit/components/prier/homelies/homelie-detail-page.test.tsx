import type { Homelie } from '../../../../../payload-types'
import { beforeAll, expect, test, describe, vi } from 'vitest'

vi.mock('../../../../../lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_SITE_URL: 'https://nimes-sud-ouest.catholique.fr' }),
}))

import { generateMetadata } from '../../../../../app/(frontend)/prier/homelies/[slug]/page'
import * as homeliesApi from '../../../../../lib/feed/homelies'

vi.mock('../../../../../lib/feed/homelies', () => ({
  getHomelieBySlug: vi.fn(),
}))

describe('HomelieDetailPage SEO Metadata', () => {
  beforeAll(() => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://nimes-sud-ouest.catholique.fr')
    vi.stubEnv('DATABASE_URL', 'postgresql://test:test@localhost/test')
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret-32-chars-minimum-ok!')
    vi.stubEnv('SUPABASE_URL', 'https://test.supabase.co')
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key')
  })
  test('génère le bon titre et la bonne description', async () => {
    vi.mocked(homeliesApi.getHomelieBySlug).mockResolvedValue({
      id: 1,
      slug: 'test-slug',
      titre: 'La Paix du Christ',
      pretre: 'Père Pierre',
      date: '2026-05-08T00:00:00Z',
      audio: { url: 'audio.mp3' },
      paroisse: 1,
      transcript: {
        root: {
          type: 'root',
          format: '',
          indent: 0,
          version: 1,
          direction: 'ltr',
          children: [
            {
              type: 'paragraph',
              children: [
                { type: 'text', text: 'Bonjour à tous, aujourdhui nous parlons de paix.' },
              ],
            },
          ],
        },
      },
    } as unknown as Homelie)

    const params = Promise.resolve({ slug: 'test-slug' })
    const metadata = await generateMetadata({ params })

    expect(metadata.title).toContain('Père Pierre')
    expect(metadata.title).toContain('8 mai 2026')
    expect(metadata.description).toContain('Bonjour à tous')
    expect((metadata.openGraph as { title?: string }).title).toContain('Père Pierre')
  })

  test("gère le cas où l'homélie n'existe pas", async () => {
    vi.mocked(homeliesApi.getHomelieBySlug).mockResolvedValue(null)
    const params = Promise.resolve({ slug: 'inexistant' })
    const metadata = await generateMetadata({ params })

    expect(metadata.title).toBe('Homélie introuvable')
  })
})
