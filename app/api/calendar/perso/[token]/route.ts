import { NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { composePersoIcs } from '@/lib/calendar/compose-perso-ics'
import { CalendarSourcesSchema } from '@/lib/calendar/sources-schema'
import { logger } from '@/lib/logger'
import { headers } from 'next/headers'

const CONSTANT_DELAY_MS = 50

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const t0 = Date.now()
  let { token } = await params
  if (token.endsWith('.ics')) {
    token = token.slice(0, -4)
  }
  const url = new URL(req.url)
  const baseUrl = `${url.protocol}//${url.host}`

  try {
    const payload = await getPayload()

    const res = await payload.find({
      collection: 'calendar-tokens',
      where: {
        and: [{ token: { equals: token } }, { revoked: { equals: false } }],
      },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })

    const doc = res.docs[0]
    if (!doc) {
      const elapsed = Date.now() - t0
      if (elapsed < CONSTANT_DELAY_MS) await sleep(CONSTANT_DELAY_MS - elapsed)
      logger.info({ ip: 'anonymized' }, 'calendar.token.not_found')
      return new NextResponse('Not Found', { status: 404 })
    }

    // Rate-limit by token
    const h = await headers()
    const _ip = h.get('cf-connecting-ip') ?? 'unknown'
    const { allowed } = await checkKVRateLimit(`calendar-token:${token}`, 60, 3600)
    if (!allowed) {
      return new NextResponse('Too Many Requests', {
        status: 429,
        headers: { 'Retry-After': '60' },
      })
    }

    // Parse sources
    const sourcesParsed = CalendarSourcesSchema.safeParse(doc.sources)
    if (!sourcesParsed.success) {
      logger.error({ tokenId: doc.id, err: sourcesParsed.error }, 'calendar.token.invalid_sources')
      return new NextResponse('Internal Server Error', { status: 500 })
    }

    const sources = sourcesParsed.data
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- typeof null === 'object' runtime guard
    const userId = typeof doc.user === 'object' && doc.user !== null ? doc.user.id : doc.user

    const now = new Date()
    const composeStart = Date.now()
    const { body, etag } = await composePersoIcs(payload, sources, userId, baseUrl, {
      now,
    })
    const composeDuration = Date.now() - composeStart

    // Debounced lastAccessedAt update (only if > 1h since last write)
    const lastAccessed = doc.lastAccessedAt ? new Date(doc.lastAccessedAt) : null
    if (!lastAccessed || now.getTime() - lastAccessed.getTime() > 3600 * 1000) {
      void payload
        .update({
          collection: 'calendar-tokens',
          id: doc.id,
          data: { lastAccessedAt: now.toISOString() },
          overrideAccess: true,
        })
        .catch(() => {
          // Silently ignore update failures
        })
    }

    const tokenMasked = `${token.slice(0, 4)}...`
    logger.info(
      { tokenIdMasked: tokenMasked, size: body.length, durationMs: composeDuration },
      'calendar.token.fetched',
    )

    const incomingEtag = req.headers.get('if-none-match')
    if (incomingEtag === etag) {
      return new NextResponse(null, { status: 304 })
    }

    return new NextResponse(body, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Cache-Control': 'private, max-age=600, stale-while-revalidate=1800',
        ETag: etag,
        'Last-Modified': now.toUTCString(),
      },
    })
  } catch (err) {
    logger.error({ err, token: `${token.slice(0, 4)}...` }, 'calendar.token.compose_error')
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}
