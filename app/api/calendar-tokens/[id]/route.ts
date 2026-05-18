import { NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { createServerClient } from '@/lib/supabase/server'
import { z } from 'zod'
import { CalendarSourcesSchema } from '@/lib/calendar/sources-schema'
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

async function getTokenDoc(id: string | number, userId: string | number) {
  const payload = await getPayload()
  const res = await payload.find({
    collection: 'calendar-tokens',
    where: {
      and: [{ id: { equals: id } }, { user: { equals: userId } }, { revoked: { equals: false } }],
    },
    limit: 1,
    overrideAccess: true,
  })
  return res.docs[0] ?? null
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })
  }

  const { allowed } = await checkKVRateLimit(`calendar-tokens:patch:${String(user.id)}`, 10, 3600)
  if (!allowed) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
  }

  const { id } = await params
  const doc = await getTokenDoc(id, user.id)
  if (!doc) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const data = body as Record<string, unknown>
  const updateData: Record<string, unknown> = {}

  if (data.label !== undefined) {
    updateData.label = typeof data.label === 'string' ? data.label : undefined
  }

  if (data.sources !== undefined) {
    const parsed = CalendarSourcesSchema.safeParse(data.sources)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'invalid_sources', details: z.treeifyError(parsed.error) },
        { status: 422 },
      )
    }
    updateData.sources = parsed.data
  }

  const payload = await getPayload()
  const updated = await payload.update({
    collection: 'calendar-tokens',
    id: doc.id,
    data: updateData,
    overrideAccess: true,
  })

  return NextResponse.json({
    id: updated.id,
    label: updated.label,
    sources: updated.sources,
    url: `/api/calendar/perso/${updated.token}.ics`,
  })
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })
  }

  const { allowed } = await checkKVRateLimit(`calendar-tokens:delete:${String(user.id)}`, 10, 3600)
  if (!allowed) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
  }

  const { id } = await params
  const doc = await getTokenDoc(id, user.id)
  if (!doc) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  const payload = await getPayload()
  const now = new Date().toISOString()

  await payload.update({
    collection: 'calendar-tokens',
    id: doc.id,
    data: { revoked: true, revokedAt: now },
    overrideAccess: true,
  })

  logger.info({ userId: user.id, reason: 'manual' }, 'calendar.token.revoked')

  return NextResponse.json({ success: true })
}
