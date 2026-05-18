import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import type { Where } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'admin-signalements' })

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
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') ?? '50', 10)))
    const statut = searchParams.get('statut') ?? 'en_attente'
    const type = searchParams.get('type')
    const motif = searchParams.get('motif')
    const q = searchParams.get('q')
    const period = searchParams.get('period') // '7j' | '30j' | null

    const where: Where = {}
    const and: Where[] = []

    if (statut !== 'tous') {
      and.push({ statut: { equals: statut } })
    }
    if (type && type !== 'tous') {
      and.push({ type: { equals: type } })
    }
    if (motif && motif !== 'tous') {
      and.push({ motif: { equals: motif } })
    }
    if (q) {
      and.push({
        or: [{ targetId: { contains: q } }, { details: { contains: q } }],
      })
    }
    if (period) {
      const days = period === '7j' ? 7 : period === '30j' ? 30 : null
      if (days) {
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
        and.push({ createdAt: { greater_than: since } })
      }
    }

    if (and.length > 0) {
      where.and = and
    }

    const result = await payload.find({
      collection: 'moderation-tickets',
      where,
      limit,
      page,
      sort: '-createdAt',
      depth: 2, // resolve signalePar and traitePar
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
    logger.error({ error }, 'admin_signalements_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
