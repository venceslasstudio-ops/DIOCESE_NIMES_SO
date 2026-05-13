/**
 * Story 8.6 — Integration : /api/cron/campagnes-sync
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

process.env.NEXT_PUBLIC_SITE_URL = 'http://localhost:3000'
process.env.DATABASE_URL = 'postgresql://localhost:5432/test'
process.env.PAYLOAD_SECRET = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2'
process.env.CRON_INTERNAL_TOKEN = 'test-cron-token-123456789012345678901234567890'

const { mockPayload } = vi.hoisted(() => ({
  mockPayload: {
    find: vi.fn(),
    create: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('payload', () => ({
  getPayload: vi.fn().mockResolvedValue(mockPayload),
  buildConfig: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

const { mockProvider } = vi.hoisted(() => ({
  mockProvider: {
    name: 'api' as 'api' | 'scraping' | 'noop',
    fetchActiveCampagnes: vi.fn().mockResolvedValue([]),
    healthCheck: vi.fn(),
  },
}))

vi.mock('@/lib/dons/providers/get-provider', () => ({
  getProvider: vi.fn(() => mockProvider),
}))

import { POST } from '@/app/api/cron/campagnes-sync/route'

describe('POST /api/cron/campagnes-sync', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPayload.find.mockResolvedValue({ docs: [] })
  })

  it('endpoint avec token → 200 + stats', async () => {
    const req = new NextRequest('http://localhost:3000/api/cron/campagnes-sync', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-cron-token-123456789012345678901234567890' },
    })

    const res = await POST(req)
    const json = (await res.json()) as { sourceMode: string; fetched: number }

    expect(res.status).toBe(200)
    expect(json.sourceMode).toBe('api')
  })

  it('endpoint sans token → 401', async () => {
    const req = new NextRequest('http://localhost:3000/api/cron/campagnes-sync', {
      method: 'POST',
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('noop provider → 200 avec fetched=0', async () => {
    mockProvider.name = 'noop'

    const req = new NextRequest('http://localhost:3000/api/cron/campagnes-sync', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-cron-token-123456789012345678901234567890' },
    })

    const res = await POST(req)
    const json = (await res.json()) as { sourceMode: string; fetched: number }

    expect(res.status).toBe(200)
    expect(json.sourceMode).toBe('noop')
    expect(json.fetched).toBe(0)
  })
})
