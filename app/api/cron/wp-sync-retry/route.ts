import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { syncDocumentToWp } from '@/lib/wp-sync/sync-document'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

export async function GET(req: Request): Promise<NextResponse> {
  const url = new URL(req.url)
  const token = url.searchParams.get('token')

  if (!token || token !== process.env.CRON_INTERNAL_TOKEN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const payload = await getPayload({ config })
    const now = new Date()

    const collections = ['annonces', 'evenements', 'homelies'] as const
    let synced = 0
    let failed = 0
    let skipped = 0

    for (const collection of collections) {
      const docs = await payload.find({
        collection,
        where: {
          and: [
            { 'wpSynced.status': { equals: 'failed' } },
            { 'wpSynced.attemptCount': { less_than: '5' } },
          ],
        },
        limit: 50,
      })

      for (const doc of docs.docs) {
        const docData = doc as unknown as Record<string, unknown>
        const wpSynced = (docData.wpSynced as Record<string, unknown> | undefined) ?? {}
        const attemptCount = (wpSynced.attemptCount as number | undefined) ?? 0
        const lastAttemptAt = wpSynced.lastAttemptAt as string | undefined

        if (lastAttemptAt) {
          const backoffMs = Math.pow(2, attemptCount) * 60 * 1000
          const nextRetryAt = new Date(lastAttemptAt).getTime() + backoffMs
          if (now.getTime() < nextRetryAt) {
            skipped++
            continue
          }
        }

        const result = await syncDocumentToWp({
          collection,
          docId: String(docData.id),
          action: 'update',
          payload,
          reason: 'retry-cron',
        })

        if (result.status === 'success') synced++
        else failed++
      }
    }

    logger.info({ synced, failed, skipped }, 'WP Sync retry cron completed')

    return NextResponse.json({ synced, failed, skipped })
  } catch (err) {
    logger.error({ err }, 'WP Sync retry cron failed')
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
