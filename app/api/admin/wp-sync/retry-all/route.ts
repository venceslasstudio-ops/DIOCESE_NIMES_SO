export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { syncDocumentToWp } from '@/lib/wp-sync/sync-document'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })

    if (user?.role !== 'super-admin') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }

    const rateLimit = await checkKVRateLimit(
      'wp-sync-retry-all:global',
      1,
      3600,
      'wp-sync-retry-all',
    )
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes', retryAfter: rateLimit.retryAfterSeconds },
        { status: 429 },
      )
    }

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
          if (Date.now() < nextRetryAt) {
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
        else if (result.status === 'skipped') skipped++
        else failed++
      }
    }

    return NextResponse.json({ synced, failed, skipped })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur serveur'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
