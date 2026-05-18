import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'

import { isPretre, isSuperAdmin } from '@/lib/payload/access'

export const dynamic = 'force-dynamic'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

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

  await payload.update({
    collection: 'campagnes-donations-cache',
    id: Number(id),
    data: {
      statut: 'terminee',
      lastFetchedAt: new Date().toISOString(),
    } as never,
    overrideAccess: true,
  })

  return NextResponse.json({ success: true })
}
