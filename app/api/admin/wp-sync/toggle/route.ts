export const runtime = 'nodejs'

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { logWpSyncAudit } from '@/lib/wp-sync/audit'

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })

    if (user?.role !== 'super-admin') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }

    const body = (await req.json()) as { enabled?: unknown }
    const enabled = body.enabled === true

    const settings = await payload.findGlobal({ slug: 'settings' })
    const settingsData = settings as unknown as Record<string, unknown>
    const previous = settingsData.wpSyncEnabled === true

    if (previous !== enabled) {
      await payload.updateGlobal({
        slug: 'settings',
        data: { wpSyncEnabled: enabled },
      })
      await logWpSyncAudit(payload, {
        action: 'wp.sync.kill-switch.toggled',
        targetId: 'settings',
        targetType: 'annonce',
        userId: String(user.id),
        extra: { from: previous, to: enabled },
      })
    }

    return NextResponse.json({ wpSyncEnabled: enabled })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur serveur'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
