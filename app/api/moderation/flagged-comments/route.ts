import { NextResponse } from 'next/server'
import { getPayload } from 'payload'

import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { getLogger } from '@/lib/logger'
import { isModerateur, isSuperAdmin, isPretre } from '@/lib/payload/access'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'flagged-comments-api' })

export async function GET(_request: Request) {
  try {
    const supabase = await createServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, message: 'Non autorisé.' }, { status: 401 })
    }

    const payload = await getPayload({ config: configPromise })

    // Vérification du rôle via Payload
    const fullUser = await payload.findByID({
      collection: 'utilisateurs',
      id: user.id,
    })

    const hasAccess = isSuperAdmin(fullUser) || isPretre(fullUser) || isModerateur(fullUser)

    if (!hasAccess) {
      return NextResponse.json({ success: false, message: 'Accès refusé.' }, { status: 403 })
    }

    // Récupérer les commentaires flaggés (is_flagged = true AND deleted_at IS NULL)
    const { data: commentaires, error } = await supabase
      .from('annonce_commentaires')
      .select(
        'id, contenu, created_at, is_flagged, deleted_at, annonce_id, user_id, public_profiles(nom)',
      )
      .eq('is_flagged', true)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (error) {
      throw error
    }

    return NextResponse.json({
      success: true,
      data: commentaires,
    })
  } catch (error) {
    logger.error({ error }, 'Erreur lors de la récupération des commentaires flaggés')
    return NextResponse.json(
      { success: false, message: 'Erreur interne du serveur.' },
      { status: 500 },
    )
  }
}
