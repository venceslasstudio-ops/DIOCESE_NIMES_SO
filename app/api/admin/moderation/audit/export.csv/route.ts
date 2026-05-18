import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'audit-export' })

export async function GET() {
  try {
    const supabase = await createServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const payload = await getPayload({ config: configPromise })
    const fullUser = await payload.findByID({
      collection: 'utilisateurs',
      id: user.id,
    })

    if (!isSuperAdmin(fullUser)) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }

    // Rate-limit : 3 exports / heure / super-admin
    const rl = await checkKVRateLimit(String(fullUser.id), 3, 3600, 'mod-audit-export')
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop d'exports. Réessayez plus tard." }, { status: 429 })
    }

    const result = await payload.find({
      collection: 'audit-logs',
      where: {
        action: {
          in: [
            'moderation.ticket.taken',
            'moderation.ticket.resolved',
            'moderation.ticket.rejected',
            'moderation.user.warned',
            'moderation.user.suspended',
            'moderation.user.lifted',
            'moderation.content.action',
            'moderation.batch_resolve',
            'account.deletion.executed',
            'user.blocked',
            'user.suspended',
            'user.verified',
            'comment.removed',
            'annonce.unpublished',
          ],
        },
      },
      limit: 1000,
      sort: '-createdAt',
    })

    const rows = result.docs.map((doc) => ({
      date: new Date(doc.createdAt).toISOString(),
      acteur: doc.userId,
      action: doc.action,
      cible: doc.targetId,
      type: doc.targetType,
    }))

    const headers = ['date', 'acteur', 'action', 'cible', 'type']
    const csv = [
      headers.join(','),
      ...rows.map((r) =>
        headers
          .map((h) => {
            const val = r[h as keyof typeof r]
            return `"${val.replace(/"/g, '""')}"`
          })
          .join(','),
      ),
    ].join('\n')

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="audit-moderation.csv"',
      },
    })
  } catch (error) {
    logger.error({ error }, 'audit_export_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
