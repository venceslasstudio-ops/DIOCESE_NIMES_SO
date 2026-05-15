import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type NextRequest } from 'next/server'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getPayload: vi.fn(),
  checkKVRateLimit: vi.fn(),
}))

vi.mock('@/lib/auth/getCurrentUser', () => ({ getCurrentUser: mocks.getCurrentUser }))
vi.mock('payload', () => ({ getPayload: mocks.getPayload, buildConfig: vi.fn() }))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('@/lib/rate-limit/kv', () => ({ checkKVRateLimit: mocks.checkKVRateLimit }))
vi.mock('@/lib/env', () => ({
  getEnv: () => ({
    NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.test',
    DIGEST_UNSUBSCRIBE_SECRET: '0123456789abcdef0123456789abcdef',
    NODE_ENV: 'test',
  }),
}))

import { POST as previewRoute } from '@/app/api/digest/preview/route'

function nextReq(url: string, init?: RequestInit): NextRequest {
  const req = new Request(url, init) as Request & { nextUrl: URL }
  req.nextUrl = new URL(url)
  return req as unknown as NextRequest
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getCurrentUser.mockResolvedValue({
    id: 1,
    role: 'super-admin',
    email: 'admin@example.com',
    nom: 'Admin Test',
    emailDigestOptIn: true,
    archived: false,
    notifPrefs: { digestEmail: { enabled: true }, byParoisse: { bethleem: { enabled: true } } },
    paroisse: { slug: 'bethleem', nom: 'Bethléem', couleur: '#8B5CF6' },
  })
  mocks.checkKVRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0, remaining: 29 })
})

describe('digest integration flow', () => {
  it('compose puis prévisualise un digest structuré', async () => {
    const payload = {
      find: vi.fn(({ collection }: { collection: string }) => {
        if (collection === 'utilisateurs') {
          return Promise.resolve({
            docs: [
              {
                id: 1,
                email: 'admin@example.com',
                nom: 'Admin Test',
                emailDigestOptIn: true,
                archived: false,
                notifPrefs: {
                  digestEmail: { enabled: true },
                  byParoisse: { bethleem: { enabled: true } },
                },
                paroisse: { slug: 'bethleem', nom: 'Bethléem', couleur: '#8B5CF6' },
              },
            ],
          })
        }
        if (collection === 'annonces') {
          return Promise.resolve({
            docs: [
              {
                id: 11,
                titre: 'Annonce de la semaine',
                slug: 'annonce-semaine',
                extrait: 'Une belle annonce paroissiale',
                publishedAt: '2026-05-09T08:00:00.000Z',
                paroisse: { slug: 'bethleem', nom: 'Bethléem' },
              },
            ],
          })
        }
        return Promise.resolve({ docs: [] })
      }),
    }
    mocks.getPayload.mockResolvedValue(payload)

    const res = await previewRoute(
      nextReq('http://localhost:3000/api/digest/preview', {
        method: 'POST',
        body: JSON.stringify({ weekISO: '2026-W19', recipientId: 1 }),
      }),
    )
    const json = (await res.json()) as {
      subject: string
      html: string
      text: string
      recipientPreview: { id: number }
    }

    expect(res.status).toBe(200)
    expect(json.subject).toContain('Bethléem')
    expect(json.html).toContain('Annonce de la semaine')
    expect(json.html).toContain('utm_source=digest')
    expect(json.text).toContain('Bonjour Admin')
    expect(json.recipientPreview.id).toBe(1)
  })
})
