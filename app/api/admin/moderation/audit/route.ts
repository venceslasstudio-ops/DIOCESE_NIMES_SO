import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import type { Where } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isSuperAdmin, isPretre, isModerateur } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'admin-audit' })

export async function GET(request: Request) {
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

    if (!isSuperAdmin(fullUser) && !isPretre(fullUser) && !isModerateur(fullUser)) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '50', 10)))
    const action = searchParams.get('action')
    const q = searchParams.get('q')

    const and: Where[] = [
      {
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
    ]

    if (action) {
      and.push({ action: { equals: action } })
    }
    if (q) {
      and.push({
        or: [{ action: { contains: q } }, { targetId: { contains: q } }],
      })
    }

    const where: Where = { and }

    const result = await payload.find({
      collection: 'audit-logs',
      where,
      limit,
      page,
      sort: '-createdAt',
    })

    return NextResponse.json({
      docs: result.docs,
      totalDocs: result.totalDocs,
      totalPages: result.totalPages,
      page: result.page,
      hasNextPage: result.hasNextPage,
      hasPrevPage: result.hasPrevPage,
    })
  } catch (error) {
    logger.error({ error }, 'admin_audit_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
