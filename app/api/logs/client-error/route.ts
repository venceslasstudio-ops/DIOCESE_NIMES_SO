import { LRUCache } from 'lru-cache'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'

import { getLogger } from '@/lib/logger'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// 30 requêtes par minute par IP
const RATE_LIMIT = 30
const WINDOW_MS = 60_000

const rateLimiter = new LRUCache<string, number[]>({
  max: 5000,
  ttl: WINDOW_MS,
})

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const hits = (rateLimiter.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  hits.push(now)
  rateLimiter.set(ip, hits)
  return hits.length > RATE_LIMIT
}

const payloadSchema = z.object({
  message: z.string().max(2000),
  stack: z.string().max(5000).optional(),
  boundary: z.string().max(100).optional(),
  route: z.string().max(500).optional(),
  requestId: z.string().max(100).optional(),
  extra: z.record(z.string(), z.unknown()).optional(),
  // userId intentionnellement absent — résoudre côté serveur depuis la session, jamais depuis le client
})

export async function POST(request: NextRequest) {
  const cfIp = request.headers.get('cf-connecting-ip')
  const xffIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const ip = cfIp ?? xffIp ?? 'unknown'

  if (isRateLimited(ip)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = payloadSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  const { message, stack, boundary, route, requestId: pageRequestId, extra } = parsed.data
  const apiRequestId = request.headers.get('x-request-id') ?? crypto.randomUUID()
  const correlationId = pageRequestId ?? apiRequestId

  const log = getLogger({ requestId: correlationId, route })
  log.error({ boundary, extra, stack }, `[client-error] ${message}`)

  return NextResponse.json({ ok: true })
}
