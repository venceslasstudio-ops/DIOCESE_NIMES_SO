export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { createWordPressRestProvider } from '@/lib/wp-sync/providers/wordpress-rest'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })

    if (!user || !['super-admin', 'pretre'].includes(user.role)) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }

    const settings = await payload.findGlobal({ slug: 'settings' })
    const settingsData = settings as unknown as Record<string, unknown>
    const wpSyncEnabled = settingsData.wpSyncEnabled === true
    const authMode = (settingsData.wpAuthMode as string | undefined) ?? 'application-password'

    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const queue = await payload.find({
      collection: 'wp-sync-queue',
      sort: '-createdAt',
      limit: 50,
      overrideAccess: true,
    })

    const successCount = await payload.count({
      collection: 'wp-sync-queue',
      where: {
        and: [
          { status: { equals: 'success' } },
          { createdAt: { greater_than_equal: sevenDaysAgo.toISOString() } },
        ],
      },
      overrideAccess: true,
    })

    const failureCount = await payload.count({
      collection: 'wp-sync-queue',
      where: {
        and: [
          { status: { equals: 'failure' } },
          { createdAt: { greater_than_equal: sevenDaysAgo.toISOString() } },
        ],
      },
      overrideAccess: true,
    })

    const skippedCount = await payload.count({
      collection: 'wp-sync-queue',
      where: {
        and: [
          { status: { equals: 'skipped' } },
          { createdAt: { greater_than_equal: sevenDaysAgo.toISOString() } },
        ],
      },
      overrideAccess: true,
    })

    let health: { ok: boolean; latencyMs: number; version?: string } = { ok: false, latencyMs: 0 }
    if (wpSyncEnabled) {
      try {
        const provider = createWordPressRestProvider(authMode)
        health = await provider.healthCheck()
      } catch {
        health = { ok: false, latencyMs: 0 }
      }
    }

    return NextResponse.json({
      wpSyncEnabled,
      health,
      kpis: {
        success: successCount.totalDocs,
        failure: failureCount.totalDocs,
        skipped: skippedCount.totalDocs,
      },
      queue: queue.docs,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur serveur'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
