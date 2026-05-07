import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { createServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

/**
 * Garantit la présence d'une ligne `utilisateurs` Payload pour la session
 * Supabase courante. Idempotent : crée si absent, sinon resync l'email.
 * Retourne `{ created: boolean }`.
 */
export async function POST() {
  const supabase = await createServerClient()
  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser()

  if (!sbUser?.email) {
    return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })
  }

  const payload = await getPayload({ config })
  const existing = await payload.find({
    collection: 'utilisateurs',
    where: { supabase_uid: { equals: sbUser.id } },
    limit: 1,
    overrideAccess: true,
  })

  if (existing.docs[0]) {
    if (existing.docs[0].email !== sbUser.email) {
      await payload.update({
        collection: 'utilisateurs',
        id: existing.docs[0].id,
        data: { email: sbUser.email },
        overrideAccess: true,
      })
    }
    return NextResponse.json({ created: false, id: existing.docs[0].id })
  }

  const meta = sbUser.user_metadata as { full_name?: string; name?: string }
  const nom = meta.full_name ?? meta.name ?? sbUser.email

  const created = await payload.create({
    collection: 'utilisateurs',
    data: {
      supabase_uid: sbUser.id,
      email: sbUser.email,
      nom,
      role: 'utilisateur',
      verifie: false,
    },
    overrideAccess: true,
  })

  return NextResponse.json({ created: true, id: created.id })
}
