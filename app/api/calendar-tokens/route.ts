import { NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { createServerClient } from '@/lib/supabase/server'
import { z } from 'zod'
import { CalendarSourcesSchema, getDefaultSources } from '@/lib/calendar/sources-schema'
import { generateCalendarToken, maskToken } from '@/lib/calendar/token-gen'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function getCurrentUser() {
  const supabase = await createServerClient()
  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser()
  if (!sbUser) return null

  const payload = await getPayload()
  const res = await payload.find({
    collection: 'utilisateurs',
    where: { supabase_uid: { equals: sbUser.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs[0] ?? null
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })
  }

  // Rate-limit
  const { allowed } = await checkKVRateLimit(`calendar-tokens:post:${String(user.id)}`, 10, 3600)
  if (!allowed) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const parsed = CalendarSourcesSchema.safeParse((body as Record<string, unknown>).sources ?? {})
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'invalid_sources', details: z.treeifyError(parsed.error) },
      { status: 422 },
    )
  }

  const sources = parsed.data
  const bodyRecord = body as Record<string, unknown>
  const label = typeof bodyRecord.label === 'string' ? bodyRecord.label : undefined

  const payload = await getPayload()

  // Check max 3 active tokens per user
  const existing = await payload.find({
    collection: 'calendar-tokens',
    where: {
      and: [{ user: { equals: user.id } }, { revoked: { equals: false } }],
    },
    limit: 100,
    overrideAccess: true,
  })

  if (existing.totalDocs >= 3) {
    return NextResponse.json({ error: 'max_tokens_exceeded' }, { status: 422 })
  }

  const token = generateCalendarToken()
  const userParoisseSlug =
    user.paroisse && typeof user.paroisse === 'object' && 'slug' in user.paroisse
      ? (user.paroisse as { slug: string }).slug
      : undefined

  const doc = await payload.create({
    collection: 'calendar-tokens',
    data: {
      user: user.id,
      token,
      label: label ?? 'Mon calendrier personnalisé',
      sources: sources.paroisses.length === 0 ? getDefaultSources(userParoisseSlug) : sources,
      revoked: false,
    },
    overrideAccess: true,
  })

  logger.info({ userId: user.id, label, sources }, 'calendar.token.created')

  return NextResponse.json(
    {
      id: doc.id,
      token,
      label: doc.label,
      url: `/api/calendar/perso/${token}.ics`,
      sources: doc.sources,
    },
    { status: 201 },
  )
}

export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })
  }

  const payload = await getPayload()
  const res = await payload.find({
    collection: 'calendar-tokens',
    where: {
      and: [{ user: { equals: user.id } }, { revoked: { equals: false } }],
    },
    sort: '-createdAt',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })

  const tokens = res.docs.map((doc) => ({
    id: doc.id,
    label: doc.label,
    tokenMasked: maskToken(doc.token),
    sources: doc.sources,
    url: `/api/calendar/perso/${doc.token}.ics`,
    createdAt: doc.createdAt,
    lastAccessedAt: doc.lastAccessedAt,
  }))

  return NextResponse.json({ tokens })
}
