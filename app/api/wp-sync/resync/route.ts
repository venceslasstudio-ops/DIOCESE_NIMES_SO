import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { syncDocumentToWp } from '@/lib/wp-sync/sync-document'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })

    if (!user || !['super-admin', 'pretre'].includes(user.role)) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }

    const rateLimit = await checkKVRateLimit(
      `wp-sync-resync:${String(user.id)}`,
      5,
      60,
      'wp-sync-resync',
    )
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes', retryAfter: rateLimit.retryAfterSeconds },
        { status: 429 },
      )
    }

    const body: { docId?: unknown; collection?: unknown } = await req.json()
    const { docId, collection } = body

    if (typeof docId !== 'string' || typeof collection !== 'string') {
      return NextResponse.json({ error: 'docId and collection required' }, { status: 400 })
    }

    const validCollections = ['annonces', 'evenements', 'homelies']
    if (!validCollections.includes(collection)) {
      return NextResponse.json({ error: 'Invalid collection' }, { status: 400 })
    }

    const result = await syncDocumentToWp({
      collection: collection as 'annonces' | 'evenements' | 'homelies',
      docId,
      action: 'update',
      payload,
      reason: 'manual',
      resetAttempts: true,
    })

    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
