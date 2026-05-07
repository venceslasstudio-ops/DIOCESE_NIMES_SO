import type { NextRequest } from 'next/server'
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock lib/logger before importing the route handler
vi.mock('@/lib/logger', () => ({
  getLogger: vi.fn(() => ({
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  })),
}))

// Mock lru-cache to avoid side-effects between tests
vi.mock('lru-cache', () => ({
  LRUCache: vi.fn().mockImplementation(() => {
    const store = new Map<string, number[]>()
    return {
      get: (k: string) => store.get(k),
      set: (k: string, v: number[]) => store.set(k, v),
    }
  }),
}))

async function makeRequest(body: unknown, ip = '1.2.3.4') {
  // Dynamically import after mocks are set up
  const { POST } = await import('@/app/api/logs/client-error/route')
  const request = {
    headers: {
      get: (key: string) => (key === 'x-forwarded-for' ? ip : null),
    },
    json: () => Promise.resolve(body),
  } as unknown as NextRequest

  return POST(request)
}

describe('POST /api/logs/client-error', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('accepte un payload valide et répond 200', async () => {
    const res = await makeRequest({
      message: 'Test error message',
      stack: 'Error: test\n  at foo (bar.ts:1)',
      boundary: 'frontend',
      route: '/prier',
      requestId: 'test-page-id-123',
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean }
    expect(body.ok).toBe(true)
  })

  it('ignore un champ userId dans le payload (champ supprimé pour sécurité)', async () => {
    // userId n'est plus accepté — le schema le strip silencieusement (Zod strict: false)
    // la requête doit quand même répondre 200
    const res = await makeRequest(
      {
        message: 'Error with userId attempt',
        userId: 'injected-user-id',
      },
      '2.3.4.5',
    )
    expect(res.status).toBe(200)
  })

  it('rejette un body JSON invalide avec 400', async () => {
    const { POST } = await import('@/app/api/logs/client-error/route')
    const request = {
      headers: { get: () => '5.6.7.8' },
      json: () => {
        throw new SyntaxError('invalid json')
      },
    } as unknown as NextRequest

    const res = await POST(request)
    expect(res.status).toBe(400)
  })

  it('rejette un message trop long avec 400', async () => {
    const res = await makeRequest(
      {
        message: 'x'.repeat(3000),
      },
      '9.9.9.9',
    )
    expect(res.status).toBe(400)
  })
})
