import { NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { createServerClient } from '@/lib/supabase/server'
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

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })
  }

  const { allowed } = await checkKVRateLimit(`calendar-tokens:rotate:${String(user.id)}`, 5, 3600)
  if (!allowed) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
  }

  const { id } = await params
  const payload = await getPayload()

  const res = await payload.find({
    collection: 'calendar-tokens',
    where: {
      and: [{ id: { equals: id } }, { user: { equals: user.id } }, { revoked: { equals: false } }],
    },
    limit: 1,
    overrideAccess: true,
  })

  const doc = res.docs[0]
  if (!doc) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  const oldToken = doc.token
  const now = new Date().toISOString()

  // Revoke old token
  await payload.update({
    collection: 'calendar-tokens',
    id: doc.id,
    data: { revoked: true, revokedAt: now },
    overrideAccess: true,
  })

  // Generate new token document with same config
  const newToken = generateCalendarToken()
  const newDoc = await payload.create({
    collection: 'calendar-tokens',
    data: {
      user: user.id,
      token: newToken,
      label: doc.label,
      sources: doc.sources,
      revoked: false,
    },
    overrideAccess: true,
  })

  logger.info({ userId: user.id, oldTokenIdMasked: maskToken(oldToken) }, 'calendar.token.rotated')

  return NextResponse.json({
    id: newDoc.id,
    token: newToken,
    url: `/api/calendar/perso/${newToken}.ics`,
  })
}
