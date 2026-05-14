import { describe, expect, it, vi, beforeEach } from 'vitest'
import type { NextRequest } from 'next/server'

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
  createAdminClient: vi.fn(() => ({
    auth: {
      admin: {
        updateUserById: vi.fn().mockResolvedValue({}),
      },
    },
  })),
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(),
  buildConfig: vi.fn((config) => config),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/payload/getLegalTexts', () => ({
  getLegalTexts: vi.fn(),
}))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(),
}))

vi.mock('@/lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_SITE_URL: 'http://localhost:3000' }),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import { POST } from '@/app/api/onboarding/complete/route'
import { createServerClient } from '@/lib/supabase/server'
import { getPayload } from 'payload'
import { getLegalTexts } from '@/lib/payload/getLegalTexts'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

function makeRequest(body: Record<string, unknown>, origin = 'http://localhost:3000') {
  return new Request('http://localhost/api/onboarding/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin },
    body: JSON.stringify(body),
  }) as unknown as NextRequest
}

describe('POST /api/onboarding/complete', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when unauthenticated', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>)

    const req = makeRequest({ cguVersion: '1.0', confidentialiteVersion: '1.0' })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('returns 422 when CGU version is outdated', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'sb-123' } } }) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>)

    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 5,
    })

    vi.mocked(getPayload).mockResolvedValue({
      find: vi.fn().mockResolvedValue({ docs: [{ id: 42 }] }),
    } as unknown as Awaited<ReturnType<typeof getPayload>>)

    vi.mocked(getLegalTexts).mockResolvedValue({
      cguVersion: '2.0',
      confidentialiteVersion: '1.0',
    } as Awaited<ReturnType<typeof getLegalTexts>>)

    const req = makeRequest({ cguVersion: '1.0', confidentialiteVersion: '1.0' })
    const res = await POST(req)
    expect(res.status).toBe(422)
    const json = (await res.json()) as unknown as Record<string, unknown>
    expect(json.error).toMatch(/obsolète/)
  })

  it('returns 422 when paroisse is invalid', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'sb-123' } } }) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>)

    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 5,
    })

    const mockPayload = {
      find: vi.fn().mockImplementation(({ collection }: { collection: string }) => {
        if (collection === 'utilisateurs') return Promise.resolve({ docs: [{ id: 42 }] })
        if (collection === 'paroisses') return Promise.resolve({ docs: [] })
        return Promise.resolve({ docs: [] })
      }),
      update: vi.fn().mockResolvedValue({}),
      create: vi.fn().mockResolvedValue({}),
    }
    vi.mocked(getPayload).mockResolvedValue(
      mockPayload as unknown as Awaited<ReturnType<typeof getPayload>>,
    )

    vi.mocked(getLegalTexts).mockResolvedValue({
      cguVersion: '1.0',
      confidentialiteVersion: '1.0',
    } as Awaited<ReturnType<typeof getLegalTexts>>)

    const req = makeRequest({ paroisseId: 999, cguVersion: '1.0', confidentialiteVersion: '1.0' })
    const res = await POST(req)
    expect(res.status).toBe(422)
    const json = (await res.json()) as unknown as Record<string, unknown>
    expect(json.error).toMatch(/Paroisse invalide/)
  })

  it('returns 429 when rate limited', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'sb-123' } } }) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>)

    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 45,
      remaining: 0,
    })

    const req = makeRequest({ cguVersion: '1.0', confidentialiteVersion: '1.0' })
    const res = await POST(req)
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('45')
  })

  it('happy path → 200, updates user, creates audit log, returns redirectTo', async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'sb-123' } } }) },
    } as unknown as Awaited<ReturnType<typeof createServerClient>>)

    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 4,
    })

    const mockUpdate = vi.fn().mockResolvedValue({ id: 42 })
    const mockCreate = vi.fn().mockResolvedValue({ id: 1 })
    const mockPayload = {
      find: vi.fn().mockImplementation(({ collection }: { collection: string }) => {
        if (collection === 'utilisateurs') return Promise.resolve({ docs: [{ id: 42 }] })
        if (collection === 'paroisses') return Promise.resolve({ docs: [{ id: 7 }] })
        return Promise.resolve({ docs: [] })
      }),
      update: mockUpdate,
      create: mockCreate,
    }
    vi.mocked(getPayload).mockResolvedValue(
      mockPayload as unknown as Awaited<ReturnType<typeof getPayload>>,
    )

    vi.mocked(getLegalTexts).mockResolvedValue({
      cguVersion: '1.0',
      confidentialiteVersion: '1.0',
    } as Awaited<ReturnType<typeof getLegalTexts>>)

    const req = makeRequest({
      paroisseId: 7,
      cguVersion: '1.0',
      confidentialiteVersion: '1.0',
      next: '/',
    })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = (await res.json()) as unknown as Record<string, unknown>
    expect(json.ok).toBe(true)
    expect(json.redirectTo).toBe('/')

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        id: 42,
        data: expect.objectContaining({
          acceptedCguVersion: '1.0',
          acceptedConfidentialiteVersion: '1.0',
          paroisse: 7,
        }),
      }),
    )

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'audit-logs',
        data: expect.objectContaining({
          action: 'onboarding.complete',
          userId: '42',
        }),
      }),
    )
  })
})
