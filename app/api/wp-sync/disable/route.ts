import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })

    if (!user || !['super-admin', 'pretre'].includes(user.role)) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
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

    await payload.update({
      collection: collection as 'annonces' | 'evenements' | 'homelies',
      id: docId,
      data: {
        wpSynced: {
          status: 'disabled',
          lastAttemptAt: new Date().toISOString(),
        },
      },
      overrideAccess: true,
    })

    return NextResponse.json({ status: 'disabled' })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    )
  }
}
