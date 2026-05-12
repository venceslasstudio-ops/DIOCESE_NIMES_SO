import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// ─── Mocks ─────────────────────────────────────────────────────────────────

const mockUser = { id: 1, email: 'test@test.com' }
const mockDoc = {
  appearancePrefs: {
    version: 1,
    theme: 'auto',
    textSize: 16,
    density: 'comfortable',
    reducedMotion: 'auto',
    liturgicalPaletteOpt: true,
  },
}

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi
    .fn()
    .mockResolvedValue({ allowed: true, retryAfterSeconds: 0, remaining: 29 }),
}))

vi.mock('@/lib/env', () => ({
  getEnv: () => ({ COOKIE_SIGNING_SECRET: 'test-secret-32-chars-at-minimum-!!!' }),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

import { GET, PATCH } from '@/app/api/preferences/appearance/route'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from 'payload'

function mockPayload() {
  const mockFind = vi.fn().mockResolvedValue({ docs: [mockDoc] })
  const mockUpdate = vi.fn().mockResolvedValue({})
  vi.mocked(getPayload).mockResolvedValue({
    find: mockFind,
    update: mockUpdate,
  } as unknown as Awaited<ReturnType<typeof getPayload>>)
  return { mockFind, mockUpdate }
}

describe('GET /api/preferences/appearance', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await GET()
    expect(res.status).toBe(401)
  })

  it('returns appearance prefs for authenticated user', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as ReturnType<typeof getCurrentUser> extends Promise<infer T> ? T : never,
    )
    mockPayload()
    const res = await GET()
    expect(res.status).toBe(200)
    const data = (await res.json()) as Record<string, unknown>
    expect(data.theme).toBe('auto')
    expect(data.textSize).toBe(16)
  })

  it('includes Cache-Control: private, no-store', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as ReturnType<typeof getCurrentUser> extends Promise<infer T> ? T : never,
    )
    mockPayload()
    const res = await GET()
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  })
})

describe('PATCH /api/preferences/appearance', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function makeRequest(body: unknown, origin = 'http://localhost:3000') {
    return new NextRequest('http://localhost:3000/api/preferences/appearance', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        origin,
        host: 'localhost:3000',
      },
      body: JSON.stringify(body),
    })
  }

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await PATCH(makeRequest({ theme: 'dark' }))
    expect(res.status).toBe(401)
  })

  it('updates theme and returns merged prefs', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as ReturnType<typeof getCurrentUser> extends Promise<infer T> ? T : never,
    )
    mockPayload()
    const res = await PATCH(makeRequest({ theme: 'dark' }))
    expect(res.status).toBe(200)
    const data = (await res.json()) as Record<string, unknown>
    expect(data.theme).toBe('dark')
  })

  it('sets Set-Cookie header when theme is updated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as ReturnType<typeof getCurrentUser> extends Promise<infer T> ? T : never,
    )
    mockPayload()
    const res = await PATCH(makeRequest({ theme: 'light' }))
    expect(res.headers.get('Set-Cookie')).toContain('aura_theme=')
  })

  it('does NOT set Set-Cookie when only textSize is updated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as ReturnType<typeof getCurrentUser> extends Promise<infer T> ? T : never,
    )
    mockPayload()
    const res = await PATCH(makeRequest({ textSize: 20 }))
    expect(res.headers.get('Set-Cookie')).toBeNull()
  })

  it('returns 422 for invalid theme value', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as ReturnType<typeof getCurrentUser> extends Promise<infer T> ? T : never,
    )
    const res = await PATCH(makeRequest({ theme: 'neon' }))
    expect(res.status).toBe(422)
  })

  it('returns 422 for invalid textSize value', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as ReturnType<typeof getCurrentUser> extends Promise<infer T> ? T : never,
    )
    const res = await PATCH(makeRequest({ textSize: 17 }))
    expect(res.status).toBe(422)
  })

  it('returns 429 when rate limit exceeded', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as ReturnType<typeof getCurrentUser> extends Promise<infer T> ? T : never,
    )
    const { checkKVRateLimit } = await import('@/lib/rate-limit/kv')
    vi.mocked(checkKVRateLimit).mockResolvedValueOnce({
      allowed: false,
      retryAfterSeconds: 30,
      remaining: 0,
    })
    const res = await PATCH(makeRequest({ theme: 'dark' }))
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('30')
  })

  it('returns 400 for malformed JSON', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as ReturnType<typeof getCurrentUser> extends Promise<infer T> ? T : never,
    )
    const req = new NextRequest('http://localhost:3000/api/preferences/appearance', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        origin: 'http://localhost:3000',
        host: 'localhost:3000',
      },
      body: 'not-json',
    })
    const res = await PATCH(req)
    expect(res.status).toBe(400)
  })
})
