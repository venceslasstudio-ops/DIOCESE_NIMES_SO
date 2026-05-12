import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const mockUser = { id: 1, email: 'test@test.com' }
const mockBlockedUser = { id: 2, nom: 'Jean Dupont', photoUrl: null, photoSaintSlug: null }

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi
    .fn()
    .mockResolvedValue({ allowed: true, retryAfterSeconds: 0, remaining: 19 }),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}))

vi.mock('@/lib/blocked/is-blocked', () => ({
  invalidateBlockCache: vi.fn(),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

import { GET, POST } from '@/app/api/blocked-users/route'
import { DELETE } from '@/app/api/blocked-users/[id]/route'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from 'payload'

function mockPayload() {
  const mockFind = vi.fn()
  const mockCreate = vi.fn().mockResolvedValue({ id: 99 })
  const mockDelete = vi.fn().mockResolvedValue({})
  vi.mocked(getPayload).mockResolvedValue({
    find: mockFind,
    create: mockCreate,
    delete: mockDelete,
  } as unknown as Awaited<ReturnType<typeof getPayload>>)
  return { mockFind, mockCreate, mockDelete }
}

describe('GET /api/blocked-users', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await GET(new NextRequest('http://localhost:3000/api/blocked-users'))
    expect(res.status).toBe(401)
  })

  it('returns paginated blocked list', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const { mockFind } = mockPayload()
    mockFind.mockResolvedValue({
      docs: [
        { id: 10, blocked: mockBlockedUser, reason: 'spam', note: null, createdAt: '2024-01-01' },
      ],
      nextPage: null,
    })
    const res = await GET(new NextRequest('http://localhost:3000/api/blocked-users'))
    expect(res.status).toBe(200)
    const data = (await res.json()) as { items: unknown[]; nextCursor: string | null }
    expect(data.items).toHaveLength(1)
    expect(data.nextCursor).toBeNull()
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
    const res = await GET(new NextRequest('http://localhost:3000/api/blocked-users'))
    expect(res.status).toBe(429)
  })
})

describe('POST /api/blocked-users', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function makeRequest(body: unknown) {
    return new NextRequest('http://localhost:3000/api/blocked-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await POST(makeRequest({ blockedUserId: 2 }))
    expect(res.status).toBe(401)
  })

  it('blocks a user and returns 201', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const { mockFind, mockCreate } = mockPayload()
    mockFind.mockResolvedValue({ docs: [mockBlockedUser] })
    const res = await POST(makeRequest({ blockedUserId: 2, reason: 'spam' }))
    expect(res.status).toBe(201)
    expect(mockCreate).toHaveBeenCalled()
  })

  it('returns 422 for self-block', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const res = await POST(makeRequest({ blockedUserId: 1 }))
    expect(res.status).toBe(422)
  })

  it('returns 404 when target user does not exist', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const { mockFind } = mockPayload()
    mockFind.mockResolvedValue({ docs: [] })
    const res = await POST(makeRequest({ blockedUserId: 999 }))
    expect(res.status).toBe(404)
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
    const res = await POST(makeRequest({ blockedUserId: 2 }))
    expect(res.status).toBe(429)
  })
})

describe('DELETE /api/blocked-users/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await DELETE(new Request('http://localhost:3000/api/blocked-users/10'), {
      params: Promise.resolve({ id: '10' }),
    })
    expect(res.status).toBe(401)
  })

  it('unblocks a user and returns 200', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const { mockFind, mockDelete } = mockPayload()
    mockFind.mockResolvedValue({ docs: [{ id: 10, user: 1, blocked: 2 }] })
    const res = await DELETE(new Request('http://localhost:3000/api/blocked-users/10'), {
      params: Promise.resolve({ id: '10' }),
    })
    expect(res.status).toBe(200)
    expect(mockDelete).toHaveBeenCalledWith(
      expect.objectContaining({ id: 10, collection: 'blocked-users' }),
    )
  })

  it('returns 404 when block record not found', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const { mockFind } = mockPayload()
    mockFind.mockResolvedValue({ docs: [] })
    const res = await DELETE(new Request('http://localhost:3000/api/blocked-users/99'), {
      params: Promise.resolve({ id: '99' }),
    })
    expect(res.status).toBe(404)
  })

  it('returns 400 for invalid id', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    const res = await DELETE(new Request('http://localhost:3000/api/blocked-users/abc'), {
      params: Promise.resolve({ id: 'abc' }),
    })
    expect(res.status).toBe(400)
  })
})
