import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn().mockResolvedValue({ allowed: true, remaining: 100 }),
}))

vi.mock('@sentry/nextjs', () => ({
  captureMessage: vi.fn(),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    warn: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}))

const { POST } = await import('@/app/api/csp-report/route')

function buildReq(headers: Record<string, string>, body: string): NextRequest {
  return new NextRequest('http://localhost/api/csp-report', {
    method: 'POST',
    headers,
    body,
  })
}

describe('POST /api/csp-report', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('retourne 204 sur rapport CSP valide (legacy)', async () => {
    const res = await POST(
      buildReq(
        { 'Content-Type': 'application/csp-report' },
        JSON.stringify({
          'csp-report': {
            'document-uri': 'https://nimes-sud.catholique.fr/',
            'violated-directive': 'script-src',
            'blocked-uri': 'https://evil.com',
          },
        }),
      ),
    )
    expect(res.status).toBe(204)
  })

  it('retourne 204 sur rapport CSP valide (modern reporting API)', async () => {
    const res = await POST(
      buildReq(
        { 'Content-Type': 'application/reports+json' },
        JSON.stringify([
          {
            type: 'csp-violation',
            url: 'https://nimes-sud.catholique.fr/',
            body: {
              blockedURL: 'https://evil.com',
              effectiveDirective: 'script-src',
            },
          },
        ]),
      ),
    )
    expect(res.status).toBe(204)
  })

  it('retourne 204 sur payload mal formé', async () => {
    const res = await POST(buildReq({ 'Content-Type': 'application/csp-report' }, 'not-json'))
    expect(res.status).toBe(204)
  })
})
