import { NextResponse } from 'next/server'
import { z } from 'zod'

import { getSearchProvider } from '@/lib/search/providers/get-provider'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getLogger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'search-api' })

const searchQuerySchema = z.object({
  q: z.string().min(1).max(200),
  indexes: z
    .union([z.string(), z.array(z.string())])
    .transform((v) => (Array.isArray(v) ? v : [v]))
    .optional(),
  paroisse: z.string().optional(),
  categorie: z.string().optional(),
  since: z.coerce.number().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
})

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)

  // Rate limit: 60 req/min per IP
  const ip =
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  const rateLimit = await checkKVRateLimit(ip, 60, 60, 'search')
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Trop de requêtes. Réessayez dans quelques instants.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateLimit.retryAfterSeconds),
          'X-RateLimit-Remaining': '0',
        },
      },
    )
  }

  // Parse query params
  const raw: Record<string, string | string[]> = {}
  searchParams.forEach((value, key) => {
    const existing = raw[key]
    if (existing !== undefined) {
      raw[key] = Array.isArray(existing) ? [...existing, value] : [existing, value]
    } else {
      raw[key] = value
    }
  })

  const parsed = searchQuerySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Paramètres de recherche invalides.', details: z.treeifyError(parsed.error) },
      { status: 400 },
    )
  }

  const { q, indexes, paroisse, categorie, since, limit, offset } = parsed.data

  try {
    const provider = getSearchProvider()

    const results = await provider.search({
      q,
      indexes,
      filters: {
        paroisseSlug: paroisse,
        categorie,
        publishedAfter: since,
      },
      limit,
      offset,
      highlight: true,
    })

    // Detect degraded mode
    const degraded = provider.name !== 'meilisearch'

    logger.info(
      {
        qLen: q.length,
        totalHits: results.totalHits,
        durationMs: results.processingTimeMs,
        provider: provider.name,
      },
      'search.api.query',
    )

    return NextResponse.json(
      {
        query: q,
        hits: results.hits,
        totalHits: results.totalHits,
        processingTimeMs: results.processingTimeMs,
        provider: provider.name,
        degraded: degraded || undefined,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=30, s-maxage=60',
          'X-RateLimit-Remaining': String(rateLimit.remaining),
        },
      },
    )
  } catch (error) {
    logger.error({ error }, 'search.api.error')
    return NextResponse.json(
      { error: 'La recherche est temporairement indisponible. Réessayez dans quelques instants.' },
      { status: 503 },
    )
  }
}

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get('cf-connecting-ip') ??
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      'unknown'
    const rateLimit = await checkKVRateLimit(ip, 60, 60, 'search')
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes. Réessayez dans quelques instants.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimit.retryAfterSeconds),
            'X-RateLimit-Remaining': '0',
          },
        },
      )
    }

    const body: unknown = await request.json()
    const parsed = searchQuerySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Paramètres de recherche invalides.', details: z.treeifyError(parsed.error) },
        { status: 400 },
      )
    }

    const { q, indexes, paroisse, categorie, since, limit, offset } = parsed.data

    const provider = getSearchProvider()
    const results = await provider.search({
      q,
      indexes,
      filters: {
        paroisseSlug: paroisse,
        categorie,
        publishedAfter: since,
      },
      limit,
      offset,
      highlight: true,
    })

    const degraded = provider.name !== 'meilisearch'

    logger.info(
      {
        qLen: q.length,
        totalHits: results.totalHits,
        durationMs: results.processingTimeMs,
        provider: provider.name,
      },
      'search.api.query',
    )

    return NextResponse.json(
      {
        query: q,
        hits: results.hits,
        totalHits: results.totalHits,
        processingTimeMs: results.processingTimeMs,
        provider: provider.name,
        degraded: degraded || undefined,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=30, s-maxage=60',
          'X-RateLimit-Remaining': String(rateLimit.remaining),
        },
      },
    )
  } catch (error) {
    logger.error({ error }, 'search.api.error')
    return NextResponse.json(
      { error: 'La recherche est temporairement indisponible. Réessayez dans quelques instants.' },
      { status: 503 },
    )
  }
}
