export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { getLogger } from '@/lib/logger'

export async function POST(req: NextRequest) {
  const logger = getLogger({ requestId: 'cron-deletion-expire' })

  if (!verifyCronToken(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const payload = await getPayload({ config })

  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)

  // Users avec token non confirmé depuis > 24h
  const usersRes = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [
        { pendingDeletionToken: { not_equals: null } },
        { deletionConfirmedAt: { equals: null } },
        { deletionRequestedAt: { less_than_equal: yesterday.toISOString() } },
      ],
    },
    limit: 100,
    overrideAccess: true,
  })

  const users = usersRes.docs as unknown as Record<string, unknown>[]
  let expired = 0

  for (const user of users) {
    const userId = user.id as string | number
    await payload.update({
      collection: 'utilisateurs',
      id: userId,
      data: {
        pendingDeletionAt: null,
        pendingDeletionToken: null,
        deletionConfirmedAt: null,
      },
      overrideAccess: true,
    })
    logger.info({ userId }, 'account.deletion.expired')
    expired++
  }

  return NextResponse.json({ ok: true, expired })
}
