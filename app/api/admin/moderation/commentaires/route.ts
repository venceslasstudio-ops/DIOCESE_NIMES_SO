import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'admin-commentaires' })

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
    const statut = searchParams.get('statut') ?? 'en_attente'
    const paroisse = searchParams.get('paroisse')
    const q = searchParams.get('q')
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') ?? '50', 10)))

    let query = supabase
      .from('annonce_commentaires')
      .select('id, contenu, created_at, is_flagged, deleted_at, annonce_id, user_id', {
        count: 'exact',
      })
      .order('created_at', { ascending: false })

    // Statut filter mapping
    if (statut === 'en_attente') {
      query = query.eq('is_flagged', true).is('deleted_at', null)
    } else if (statut === 'approuve') {
      query = query.eq('is_flagged', false).is('deleted_at', null)
    } else if (statut === 'supprime') {
      query = query.not('deleted_at', 'is', null)
    } else {
      // 'tous' — flagged comments focus, but include all for completeness
      query = query.eq('is_flagged', true)
    }

    if (paroisse) {
      // Indirect filter via annonce → paroisse not available in comment table
      // Skip for now; would need a join or subquery
    }
    if (q) {
      query = query.ilike('contenu', `%${q}%`)
    }

    const offset = (page - 1) * limit
    query = query.range(offset, offset + limit - 1)

    const { data, error, count } = await query

    if (error) {
      throw error
    }

    // Fetch author names separately via public_profiles view
    const docs = data
    const userIds = [
      ...new Set(docs.map((d) => (d as { user_id?: string }).user_id).filter(Boolean)),
    ]
    let profiles: Record<string, string> = {}
    if (userIds.length > 0) {
      const { data: profileData } = await supabase
        .from('public_profiles')
        .select('user_id, nom')
        .in('user_id', userIds)
      if (profileData) {
        profiles = Object.fromEntries(
          (profileData as { user_id: string; nom: string }[]).map((p) => [p.user_id, p.nom]),
        )
      }
    }

    const enrichedDocs = docs.map((doc) => ({
      ...(doc as Record<string, unknown>),
      public_profiles: { nom: profiles[(doc as { user_id?: string }).user_id ?? ''] ?? null },
    }))

    const totalDocs = count ?? 0
    const totalPages = Math.ceil(totalDocs / limit)

    return NextResponse.json({
      docs: enrichedDocs,
      totalDocs,
      totalPages,
      page,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    })
  } catch (error) {
    logger.error({ error }, 'admin_commentaires_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
