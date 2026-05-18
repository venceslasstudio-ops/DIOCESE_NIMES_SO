import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import type { Where } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'admin-comptes' })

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
    const paroisse = searchParams.get('paroisse')
    const age = searchParams.get('age') // '<7j' | '7-30j' | '>30j'
    const q = searchParams.get('q')
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
    const limit = 50

    const and: Where[] = [
      { verifie: { equals: false } },
      { archived: { equals: false } },
      {
        role: {
          in: ['utilisateur', 'utilisateur-verifie'],
        },
      },
    ]

    if (paroisse) {
      and.push({ paroisse: { equals: paroisse } })
    }

    if (age) {
      const now = new Date()
      if (age === '<7j') {
        const since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
        and.push({ createdAt: { greater_than: since } })
      } else if (age === '7-30j') {
        const since30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
        const since7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
        and.push({
          and: [{ createdAt: { greater_than: since30 } }, { createdAt: { less_than: since7 } }],
        })
      } else if (age === '>30j') {
        const since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
        and.push({ createdAt: { less_than: since } })
      }
    }

    if (q) {
      and.push({ or: [{ nom: { contains: q } }, { email: { contains: q } }] })
    }

    const where: Where = and.length > 0 ? { and } : {}

    const result = await payload.find({
      collection: 'utilisateurs',
      where,
      limit,
      page,
      sort: '-createdAt',
      depth: 1,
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
    logger.error({ error }, 'admin_comptes_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
