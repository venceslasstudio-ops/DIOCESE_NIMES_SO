import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'moderation-counts' })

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

    if (!isSuperAdmin(fullUser) && !isPretre(fullUser) && !isModerateur(fullUser)) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }

    const [pendingTickets, pendingAccounts, flaggedComments] = await Promise.all([
      payload.count({
        collection: 'moderation-tickets',
        where: { statut: { equals: 'en_attente' } },
      }),
      payload.count({
        collection: 'utilisateurs',
        where: {
          and: [
            { verifie: { equals: false } },
            { archived: { equals: false } },
            {
              role: {
                in: ['utilisateur', 'utilisateur-verifie'],
              },
            },
          ],
        },
      }),
      supabase
        .from('annonce_commentaires')
        .select('*', { count: 'exact', head: true })
        .eq('is_flagged', true)
        .is('deleted_at', null),
    ])

    return NextResponse.json({
      signalements: pendingTickets.totalDocs,
      commentaires: flaggedComments.count ?? 0,
      comptes: pendingAccounts.totalDocs,
      contenus: 0, // TODO: stories 4.x content flags
      audit: 0,
    })
  } catch (error) {
    logger.error({ error }, 'moderation_counts_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
