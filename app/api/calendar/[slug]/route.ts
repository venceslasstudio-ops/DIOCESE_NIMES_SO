import { NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { generateParoisseIcs, hashContent } from '@/lib/calendar/ics-generator'
import { withSpan } from '@/lib/sentry/with-span'
import { headers } from 'next/headers'
import type { Where } from 'payload'

export const dynamic = 'force-dynamic'

const VALID_SLUGS = new Set([
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
  'toutes',
])
const PAROISSE_NOMS: Record<string, string> = {
  bethleem: 'Bethléem',
  'notre-dame-des-enfants': 'Notre-Dame des Enfants',
  caissargues: 'Caissargues',
  'saint-pierre': 'Saint-Pierre',
  'saint-cesaire': 'Saint-Césaire',
}

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params
  return withSpan('calendar.ics', 'calendar.ics.render', { paroisseSlug: rawSlug }, async () => {
    let slug = rawSlug

    if (slug.endsWith('.ics')) {
      slug = slug.slice(0, -4)
    }

    if (!VALID_SLUGS.has(slug)) {
      return new NextResponse('Not Found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain' },
      })
    }

    const h = await headers()
    const ip = h.get('cf-connecting-ip') ?? 'unknown'
    const { allowed } = await checkKVRateLimit(`ics:${ip}`, 60, 60)

    if (!allowed) {
      return new NextResponse('Too Many Requests', {
        status: 429,
        headers: { 'Content-Type': 'text/plain', 'Retry-After': '60' },
      })
    }

    const payload = await getPayload()
    const now = new Date()
    const past30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const future12mo = new Date(now.getFullYear(), now.getMonth() + 12, now.getDate())

    const andClauses: Where[] = [
      { statut: { equals: 'published' } },
      { dateDebut: { greater_than_equal: past30.toISOString() } },
      { dateDebut: { less_than_equal: future12mo.toISOString() } },
    ]

    if (slug !== 'toutes') {
      andClauses.push({ 'paroisses.slug': { equals: slug } })
    }

    const queryWhere: Where = { and: andClauses }

    const res = await payload.find({
      collection: 'evenements',
      where: queryWhere,
      sort: 'dateDebut',
      limit: 500,
      depth: 1,
    })
    const docs = res.docs

    const baseUrl = new URL(req.url).origin
    const icsContent = generateParoisseIcs(slug, docs, PAROISSE_NOMS[slug] ?? slug, baseUrl)
    const etag = `"${hashContent(icsContent)}"`

    const incomingEtag = req.headers.get('if-none-match')
    if (incomingEtag === etag) {
      return new NextResponse(null, { status: 304 })
    }

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="paroisse-${slug}.ics"`,
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        ETag: etag,
      },
    })
  })
}
