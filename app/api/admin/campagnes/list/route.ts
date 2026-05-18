import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'

import { isPretre, isSuperAdmin } from '@/lib/payload/access'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const payload = await getPayload({ config: configPromise })
  const fullUser = await payload.findByID({
    collection: 'utilisateurs',
    id: user.id,
  })

  if (!isSuperAdmin(fullUser) && !isPretre(fullUser)) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  const result = await payload.find({
    collection: 'campagnes-donations-cache',
    depth: 0,
    limit: 1000,
    sort: '-priorite',
    overrideAccess: true,
  })

  const campagnes = result.docs.map((doc) => ({
    id: doc.id,
    externalId: doc.externalId,
    titre: doc.titre,
    slug: doc.slug,
    statut: doc.statut,
    categorie: doc.categorie,
    priorite: doc.priorite,
    lastFetchedAt: doc.lastFetchedAt,
    sourceMode: doc.sourceMode,
  }))

  return NextResponse.json({ campagnes })
}
