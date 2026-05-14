/**
 * Story 8.3 — Intégration : endpoint public `/api/feuille/[paroisse]`
 *
 * Couvre : validation slug, validation week, 200 PDF, 304, 404, 400, 503, 429,
 * Content-Disposition inline vs attachment, headers cache, CORS.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { NextRequest } from 'next/server'

const mockFetch = vi.hoisted(() => vi.fn())
vi.stubGlobal('fetch', mockFetch)

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    NEXT_PUBLIC_SITE_URL: 'https://nimes-sud.catholique.fr',
    SUPABASE_URL: 'https://test.supabase.co',
    S3_BUCKET_FEUILLES: 'feuilles-paroissiales',
    FEUILLE_IP_SALT: 'test-salt',
    NODE_ENV: 'test',
  })),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(),
}))

import { GET } from '@/app/api/feuille/[paroisse]/route'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

function makeRequest(
  slug: string,
  opts?: { week?: string; download?: boolean; headers?: Record<string, string> },
): NextRequest {
  const url = new URL(`https://nimes-sud.catholique.fr/api/feuille/${slug}`)
  if (opts?.week) url.searchParams.set('week', opts.week)
  if (opts?.download) url.searchParams.set('download', '1')

  const headers = new Headers({ origin: 'https://nimes-sud.catholique.fr' })
  if (opts?.headers) {
    for (const [k, v] of Object.entries(opts.headers)) {
      headers.set(k, v)
    }
  }

  return new Request(url.toString(), { headers }) as unknown as NextRequest
}

function mockSupabaseHead(ok: boolean, status: number, headers?: Record<string, string>) {
  mockFetch.mockResolvedValue({
    ok,
    status,
    headers: new Headers(headers),
  })
}

function mockSupabaseGet(
  ok: boolean,
  status: number,
  headers?: Record<string, string>,
  body?: ReadableStream,
) {
  mockFetch.mockResolvedValue({
    ok,
    status,
    headers: new Headers(headers),
    body: body ?? new ReadableStream(),
  })
}

describe('GET /api/feuille/[paroisse]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 60,
    })
  })

  it('retourne 200 PDF avec les bons headers', async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          etag: '"abc123"',
          'content-length': '256000',
          'last-modified': 'Mon, 12 May 2026 10:00:00 GMT',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          'content-type': 'application/pdf',
        }),
        body: new ReadableStream(),
      })

    const req = makeRequest('bethleem')
    const res = await GET(req, { params: Promise.resolve({ paroisse: 'bethleem' }) })

    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('application/pdf')
    expect(res.headers.get('Content-Disposition')).toContain('inline')
    expect(res.headers.get('Content-Disposition')).toContain('feuille-paroissiale-bethleem')
    expect(res.headers.get('ETag')).toBe('"abc123"')
    expect(res.headers.get('Cache-Control')).toContain('public')
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
    expect(res.headers.get('Content-Security-Policy')).toBe("sandbox; frame-ancestors 'self'")
  })

  it('retourne 304 si If-None-Match correspond', async () => {
    mockSupabaseHead(true, 200, { etag: '"abc123"' })

    const req = makeRequest('bethleem', {
      headers: { 'if-none-match': '"abc123"' },
    })
    const res = await GET(req, { params: Promise.resolve({ paroisse: 'bethleem' }) })

    expect(res.status).toBe(304)
    expect(res.headers.get('ETag')).toBe('"abc123"')
    expect(res.headers.get('Cache-Control')).toContain('public')
  })

  it('retourne 404 si le PDF n’existe pas dans Supabase', async () => {
    mockSupabaseHead(false, 404)

    const req = makeRequest('bethleem', { week: '2026-W30' })
    const res = await GET(req, { params: Promise.resolve({ paroisse: 'bethleem' }) })

    expect(res.status).toBe(404)
    const json = (await res.json()) as unknown as Record<string, unknown>
    expect(json.error).toBe('NOT_FOUND')
    expect(json.message).toContain('indisponible')
  })

  it('retourne 400 pour un slug de paroisse invalide', async () => {
    const req = makeRequest('paroisse-inconnue')
    const res = await GET(req, { params: Promise.resolve({ paroisse: 'paroisse-inconnue' }) })

    expect(res.status).toBe(400)
    const json = (await res.json()) as unknown as Record<string, unknown>
    expect(json.error).toBe('INVALID_PARISH')
  })

  it('retourne 400 pour un format de week invalide', async () => {
    const req = makeRequest('bethleem', { week: 'invalid' })
    const res = await GET(req, { params: Promise.resolve({ paroisse: 'bethleem' }) })

    expect(res.status).toBe(400)
    const json = (await res.json()) as unknown as Record<string, unknown>
    expect(json.error).toBe('INVALID_WEEK_FORMAT')
  })

  it('force Content-Disposition: attachment avec ?download=1', async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({
          etag: '"abc123"',
          'content-length': '256000',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        body: new ReadableStream(),
      })

    const req = makeRequest('bethleem', { download: true })
    const res = await GET(req, { params: Promise.resolve({ paroisse: 'bethleem' }) })

    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Disposition')).toContain('attachment')
  })

  it('retourne 429 si rate limit dépassé', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 55,
      remaining: 0,
    })

    const req = makeRequest('bethleem')
    const res = await GET(req, { params: Promise.resolve({ paroisse: 'bethleem' }) })

    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('55')
  })

  it('retourne 503 si Supabase retourne 500', async () => {
    mockSupabaseHead(false, 500)

    const req = makeRequest('bethleem')
    const res = await GET(req, { params: Promise.resolve({ paroisse: 'bethleem' }) })

    expect(res.status).toBe(503)
    expect(res.headers.get('Retry-After')).toBe('60')
  })

  it('retourne 503 si Supabase est injoignable (timeout)', async () => {
    mockFetch.mockRejectedValue(new Error('fetch failed'))

    const req = makeRequest('bethleem')
    const res = await GET(req, { params: Promise.resolve({ paroisse: 'bethleem' }) })

    expect(res.status).toBe(503)
    expect(res.headers.get('Retry-After')).toBe('60')
  })

  it('retourne 403 pour une origine CORS non autorisée', async () => {
    const url = new URL('https://nimes-sud.catholique.fr/api/feuille/bethleem')
    const req = new Request(url.toString(), {
      headers: { origin: 'https://evil.com' },
    }) as unknown as NextRequest

    const res = await GET(req, { params: Promise.resolve({ paroisse: 'bethleem' }) })
    expect(res.status).toBe(403)
  })

  it('accepte une origine *.pages.dev', async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ etag: '"abc123"', 'content-length': '256000' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        body: new ReadableStream(),
      })

    const url = new URL('https://nimes-sud.catholique.fr/api/feuille/bethleem')
    const req = new Request(url.toString(), {
      headers: { origin: 'https://my-branch.pages.dev' },
    }) as unknown as NextRequest

    const res = await GET(req, { params: Promise.resolve({ paroisse: 'bethleem' }) })
    expect(res.status).toBe(200)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://my-branch.pages.dev')
  })
})
