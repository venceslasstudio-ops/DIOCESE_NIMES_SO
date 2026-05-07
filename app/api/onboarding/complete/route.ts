import { NextResponse, type NextRequest } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { z } from 'zod'

import { createServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

const BodySchema = z.object({
  paroisseSlug: z.string().min(1),
  cguVersion: z.string().min(1),
  confidentialiteVersion: z.string().min(1),
})

export async function POST(request: NextRequest) {
  const supabase = await createServerClient()
  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser()

  if (!sbUser) {
    return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })
  }

  const raw: unknown = await request.json().catch(() => null)
  const parsed = BodySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides.' }, { status: 400 })
  }
  const { paroisseSlug, cguVersion, confidentialiteVersion } = parsed.data

  const payload = await getPayload({ config })

  // Résolution de la paroisse par slug
  const paroisseRes = await payload.find({
    collection: 'paroisses',
    where: { slug: { equals: paroisseSlug } },
    limit: 1,
    overrideAccess: true,
  })
  const paroisse = paroisseRes.docs[0]
  if (!paroisse) {
    return NextResponse.json({ error: 'Paroisse introuvable.' }, { status: 400 })
  }

  // Récupération du user Payload
  const userRes = await payload.find({
    collection: 'utilisateurs',
    where: { supabase_uid: { equals: sbUser.id } },
    limit: 1,
    overrideAccess: true,
  })
  const userDoc = userRes.docs[0]
  if (!userDoc) {
    return NextResponse.json({ error: 'Utilisateur introuvable.' }, { status: 404 })
  }

  await payload.update({
    collection: 'utilisateurs',
    id: userDoc.id,
    data: {
      paroisse: paroisse.id,
      acceptedCguVersion: cguVersion,
      acceptedConfidentialiteVersion: confidentialiteVersion,
    },
    overrideAccess: true,
  })

  return NextResponse.json({ ok: true })
}
