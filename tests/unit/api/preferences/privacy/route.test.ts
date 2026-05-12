import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const mockUser = {
  id: 1,
  email: 'test@test.com',
  privacyPrefs: {
    version: 1,
    profileVisibility: 'paroisse',
    messageFromWhom: 'paroisse',
    vieParoisseDisplay: 'initial',
    searchableInDirectory: false,
    showInBenevolatBoard: true,
    allowComments: true,
    cookies: { analytics: true, preferences: true },
  },
}
const mockDoc = { privacyPrefs: mockUser.privacyPrefs }

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi
    .fn()
    .mockResolvedValue({ allowed: true, retryAfterSeconds: 0, remaining: 29 }),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

import { GET, PATCH } from '@/app/api/preferences/privacy/route'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from 'payload'

function mockPayload() {
  const mockFind = vi.fn().mockResolvedValue({ docs: [mockDoc] })
  const mockUpdate = vi.fn().mockResolvedValue({})
  vi.mocked(getPayload).mockResolvedValue({
    find: mockFind,
    update: mockUpdate,
    count: vi.fn().mockResolvedValue({ totalDocs: 42 }),
  } as unknown as Awaited<ReturnType<typeof getPayload>>)
  return { mockFind, mockUpdate }
}

describe('GET /api/preferences/privacy', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await GET()
    expect(res.status).toBe(401)
  })

  it('returns privacy prefs for authenticated user', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const res = await GET()
    expect(res.status).toBe(200)
    const data = (await res.json()) as Record<string, unknown>
    expect(data.profileVisibility).toBe('paroisse')
    expect(data.messageFromWhom).toBe('paroisse')
  })
})

describe('PATCH /api/preferences/privacy', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function makeRequest(body: unknown) {
    return new NextRequest('http://localhost:3000/api/preferences/privacy', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await PATCH(makeRequest({ profileVisibility: 'public' }))
    expect(res.status).toBe(401)
  })

  it('updates profileVisibility and returns merged prefs', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    mockPayload()
    const res = await PATCH(makeRequest({ profileVisibility: 'public' }))
    expect(res.status).toBe(200)
    const data = (await res.json()) as Record<string, unknown>
    expect(data.profileVisibility).toBe('public')
  })

  it('deep merges cookies sub-object', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    mockPayload()
    const res = await PATCH(makeRequest({ cookies: { analytics: false } }))
    expect(res.status).toBe(200)
    const data = (await res.json()) as Record<string, unknown>
    const cookies = data.cookies as Record<string, boolean>
    expect(cookies.analytics).toBe(false)
    expect(cookies.preferences).toBe(true)
  })

  it('returns 422 for invalid visibility value', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const res = await PATCH(makeRequest({ profileVisibility: 'everyone' }))
    expect(res.status).toBe(422)
  })

  it('returns 429 when rate limit exceeded', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const { checkKVRateLimit } = await import('@/lib/rate-limit/kv')
    vi.mocked(checkKVRateLimit).mockResolvedValueOnce({
      allowed: false,
      retryAfterSeconds: 30,
      remaining: 0,
    })
    const res = await PATCH(makeRequest({ profileVisibility: 'public' }))
    expect(res.status).toBe(429)
  })

  it('returns 400 for malformed JSON', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const req = new NextRequest('http://localhost:3000/api/preferences/privacy', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: 'not-json',
    })
    const res = await PATCH(req)
    expect(res.status).toBe(400)
  })
})
