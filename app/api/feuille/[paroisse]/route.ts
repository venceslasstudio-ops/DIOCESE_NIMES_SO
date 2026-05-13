export const runtime = 'edge'

import { type NextRequest } from 'next/server'
import { z } from 'zod'

import { getWeekIsoLabel } from '@/lib/feuille-paroissiale/week'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

const VALID_PARISHES = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
] as const

const WEEK_REGEX = /^\d{4}-W\d{2}$/

const querySchema = z.object({
  week: z.string().regex(WEEK_REGEX, 'Format attendu : yyyy-Www').optional(),
  download: z.literal('1').optional(),
  version: z.string().regex(/^\d+$/, 'Version doit être un nombre').optional(),
})

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  )
}

function hashIp(ip: string, salt: string): string {
  // Hash simple + salt pour anonymisation IP (AC-10)
  const str = ip + salt
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i)
    h |= 0
  }
  return `ip_${Math.abs(h).toString(36)}`
}

function getFeuilleBucket(): string {
  return getEnv().S3_BUCKET_FEUILLES
}

function buildPublicUrl(supabaseUrl: string, bucket: string, slug: string, week: string): string {
  const base = supabaseUrl.replace(/\/$/, '')
  return `${base}/storage/v1/object/public/${bucket}/feuilles/${slug}/${week}.pdf`
}

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries = 1,
  timeoutMs = 2000,
): Promise<Response> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => {
    controller.abort()
  }, timeoutMs)

  try {
    const res = await fetch(url, { ...options, signal: controller.signal })
    clearTimeout(timeoutId)
    if (res.status >= 500 && retries > 0) {
      await new Promise((r) => setTimeout(r, 500))
      return await fetchWithRetry(url, options, retries - 1, timeoutMs)
    }
    return res
  } catch {
    clearTimeout(timeoutId)
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 500))
      return await fetchWithRetry(url, options, retries - 1, timeoutMs)
    }
    throw new Error('Upstream fetch failed after retry')
  }
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  extraHeaders?: Record<string, string>,
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  })
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v)
    }
  }
  return new Response(JSON.stringify(body), { status, headers })
}

function buildBaseCacheHeaders(weekIso: string, etag: string | null): Headers {
  const headers = new Headers()
  headers.set('Cache-Control', 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400')
  headers.set('Vary', 'Accept-Encoding')
  if (etag) {
    headers.set('ETag', etag)
  }
  headers.set('X-Feuille-Week', weekIso)
  return headers
}

function isAllowedOrigin(origin: string | null, siteUrl: string): boolean {
  if (!origin) return true
  if (origin === siteUrl) return true
  // Cloudflare Pages previews
  if (/^https:\/\/.*\.pages\.dev$/.test(origin)) return true
  // Local dev
  if (origin === 'http://localhost:3000') return true
  return false
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ paroisse: string }> }) {
  const startMs = Date.now()
  const { paroisse: paroisseSlug } = await params

  // 1. Validate parish slug
  if (!VALID_PARISHES.includes(paroisseSlug as (typeof VALID_PARISHES)[number])) {
    return jsonResponse(400, { error: 'INVALID_PARISH' })
  }

  // 2. Parse and validate query params
  const { searchParams } = new URL(req.url)
  const parsedQuery = querySchema.safeParse({
    week: searchParams.get('week') ?? undefined,
    download: searchParams.get('download') ?? undefined,
    version: searchParams.get('version') ?? undefined,
  })

  if (!parsedQuery.success) {
    const firstIssue = parsedQuery.error.issues[0]
    const field = firstIssue?.path[0]
    if (field === 'week') {
      return jsonResponse(400, { error: 'INVALID_WEEK_FORMAT', expected: 'yyyy-Www' })
    }
    return jsonResponse(400, {
      error: 'INVALID_PARAM',
      message: firstIssue?.message ?? 'Paramètre invalide',
    })
  }

  const { week: weekParam, download } = parsedQuery.data

  let weekIso: string
  if (weekParam) {
    weekIso = weekParam
  } else {
    weekIso = getWeekIsoLabel(new Date())
  }

  // 3. Rate limit (60 req / min / IP)
  const env = getEnv()
  const ip = getClientIp(req)
  const ipHash = hashIp(ip, env.FEUILLE_IP_SALT)
  const rl = await checkKVRateLimit(ipHash, 60, 60, 'feuille')
  if (!rl.allowed) {
    return jsonResponse(
      429,
      { error: 'RATE_LIMITED' },
      { 'Retry-After': String(rl.retryAfterSeconds) },
    )
  }

  // 4. CORS check
  const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  const origin = req.headers.get('origin')
  if (!isAllowedOrigin(origin, siteUrl)) {
    return jsonResponse(403, { error: 'FORBIDDEN' })
  }

  // 5. Build Supabase public URL
  const supabaseUrl = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL
  if (!supabaseUrl) {
    logger.error({ paroisseSlug, weekIso }, 'feuille.endpoint.missing_supabase_url')
    return jsonResponse(503, { error: 'UPSTREAM_UNAVAILABLE' }, { 'Retry-After': '60' })
  }

  const bucket = getFeuilleBucket()
  const publicUrl = buildPublicUrl(supabaseUrl, bucket, paroisseSlug, weekIso)

  // 6. HEAD to Supabase for ETag and metadata
  let headRes: Response
  try {
    headRes = await fetchWithRetry(publicUrl, { method: 'HEAD' }, 1, 2000)
  } catch (err) {
    logger.error({ paroisseSlug, weekIso, err }, 'feuille.endpoint.head_error')
    return jsonResponse(503, { error: 'UPSTREAM_UNAVAILABLE' }, { 'Retry-After': '60' })
  }

  if (headRes.status === 404) {
    return jsonResponse(404, {
      error: 'NOT_FOUND',
      message: 'Feuille indisponible pour cette semaine',
    })
  }

  if (headRes.status >= 500) {
    return jsonResponse(503, { error: 'UPSTREAM_UNAVAILABLE' }, { 'Retry-After': '60' })
  }

  if (!headRes.ok) {
    logger.error(
      { paroisseSlug, weekIso, status: headRes.status },
      'feuille.endpoint.head_unexpected',
    )
    return jsonResponse(503, { error: 'UPSTREAM_UNAVAILABLE' }, { 'Retry-After': '60' })
  }

  const etag = headRes.headers.get('etag')
  const lastModified = headRes.headers.get('last-modified')
  const contentLength = headRes.headers.get('content-length')

  // 7. 304 checks
  const ifNoneMatch = req.headers.get('if-none-match')
  if (ifNoneMatch && etag) {
    // Weak comparison (ignore W/ prefix)
    const clientTag = ifNoneMatch.replace(/^W\//, '')
    const serverTag = etag.replace(/^W\//, '')
    if (clientTag === serverTag) {
      const headers = buildBaseCacheHeaders(weekIso, etag)
      headers.set('X-Feuille-Source', 'cdn')
      headers.set('X-Robots-Tag', 'noindex, nofollow')
      if (lastModified) {
        headers.set('Last-Modified', lastModified)
      }
      const durationMs = Date.now() - startMs
      logger.info(
        { paroisseSlug, weekIso, cache: 'hit', durationMs, status: 304 },
        'feuille.endpoint.hit',
      )
      return new Response(null, { status: 304, headers })
    }
  }

  const ifModifiedSince = req.headers.get('if-modified-since')
  if (ifModifiedSince && lastModified) {
    const clientDate = new Date(ifModifiedSince)
    const serverDate = new Date(lastModified)
    if (!isNaN(clientDate.getTime()) && !isNaN(serverDate.getTime()) && serverDate <= clientDate) {
      const headers = buildBaseCacheHeaders(weekIso, etag)
      headers.set('X-Feuille-Source', 'cdn')
      headers.set('X-Robots-Tag', 'noindex, nofollow')
      if (lastModified) {
        headers.set('Last-Modified', lastModified)
      }
      const durationMs = Date.now() - startMs
      logger.info(
        { paroisseSlug, weekIso, cache: 'hit', durationMs, status: 304 },
        'feuille.endpoint.hit',
      )
      return new Response(null, { status: 304, headers })
    }
  }

  // 8. GET the PDF body
  let pdfRes: Response
  try {
    pdfRes = await fetchWithRetry(publicUrl, { method: 'GET' }, 1, 2000)
  } catch (err) {
    logger.error({ paroisseSlug, weekIso, err }, 'feuille.endpoint.get_error')
    return jsonResponse(503, { error: 'UPSTREAM_UNAVAILABLE' }, { 'Retry-After': '60' })
  }

  if (!pdfRes.ok) {
    return jsonResponse(503, { error: 'UPSTREAM_UNAVAILABLE' }, { 'Retry-After': '60' })
  }

  // 9. Build response headers
  const dispositionType = download ? 'attachment' : 'inline'
  const filename = `feuille-paroissiale-${paroisseSlug}-${weekIso}.pdf`

  const headers = buildBaseCacheHeaders(weekIso, etag)
  headers.set('Content-Type', 'application/pdf')
  if (contentLength) {
    headers.set('Content-Length', contentLength)
  }
  headers.set('Content-Disposition', `${dispositionType}; filename="${filename}"`)
  if (lastModified) {
    headers.set('Last-Modified', lastModified)
  }
  headers.set('Content-Security-Policy', "sandbox; frame-ancestors 'self'")
  headers.set('X-Robots-Tag', 'noindex, nofollow')
  headers.set('X-Feuille-Source', 'cdn')

  // CORS
  if (origin && isAllowedOrigin(origin, siteUrl)) {
    headers.set('Access-Control-Allow-Origin', origin)
    headers.set('Vary', 'Origin, Accept-Encoding')
  }

  const durationMs = Date.now() - startMs
  logger.info(
    { paroisseSlug, weekIso, cache: 'miss', durationMs, status: 200 },
    'feuille.endpoint.hit',
  )

  return new Response(pdfRes.body, { status: 200, headers })
}

export function OPTIONS(req: NextRequest) {
  const env = getEnv()
  const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  const origin = req.headers.get('origin')
  const allowedOrigin = origin && isAllowedOrigin(origin, siteUrl) ? origin : siteUrl

  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Accept, If-None-Match, If-Modified-Since',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    },
  })
}
