import { NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { logger } from '@/lib/logger'
import { getEnv } from '@/lib/env'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const env = getEnv()
  const authHeader = request.headers.get('authorization')
  const expected = `Bearer ${env.CRON_INTERNAL_TOKEN ?? env.CRON_SECRET ?? ''}`

  if (authHeader !== expected) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const payload = await getPayload()
  const now = new Date()

  // 1. Soft-deleted tokens older than 30 days → hard delete
  const cutoff30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const toDelete = await payload.find({
    collection: 'calendar-tokens',
    where: {
      and: [{ revoked: { equals: true } }, { revokedAt: { less_than: cutoff30.toISOString() } }],
    },
    limit: 1000,
    overrideAccess: true,
  })

  let deletedCount = 0
  for (const doc of toDelete.docs) {
    await payload.delete({
      collection: 'calendar-tokens',
      id: doc.id,
      overrideAccess: true,
    })
    deletedCount++
  }

  // 2. Tokens inactive for > 365 days → revoke + notify (stub email)
  const cutoff365 = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
  const toRotate = await payload.find({
    collection: 'calendar-tokens',
    where: {
      and: [
        { revoked: { equals: false } },
        { lastAccessedAt: { less_than: cutoff365.toISOString() } },
      ],
    },
    limit: 1000,
    depth: 1,
    overrideAccess: true,
  })

  let rotatedCount = 0
  for (const doc of toRotate.docs) {
    await payload.update({
      collection: 'calendar-tokens',
      id: doc.id,
      data: { revoked: true, revokedAt: now.toISOString() },
      overrideAccess: true,
    })
    rotatedCount++
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- typeof null === 'object' runtime guard
    const user = typeof doc.user === 'object' && doc.user !== null ? doc.user : null
    logger.info(
      { userId: user?.id, tokenId: doc.id, reason: 'inactive_1y' },
      'calendar.token.revoked',
    )
    // Email notification stub — story 5.x email infrastructure can be wired here
  }

  logger.info({ deletedCount, rotatedCount }, 'calendar.tokens.cleanup_done')

  return NextResponse.json({
    success: true,
    deleted: deletedCount,
    rotated: rotatedCount,
  })
}
