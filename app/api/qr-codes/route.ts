import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { createServerClient } from '@/lib/supabase/server'
import { getSetting } from '@/lib/payload/getSettings'
import { isSuperAdmin, isPretre, isModerateur } from '@/lib/payload/access'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/**
 * POST /api/qr-codes
 *
 * Story 6.10 — Création programmatique d'un QR code (admin/modérateur/prêtre).
 */
export async function POST(req: NextRequest) {
  // 1. Auth
  const supabase = await createServerClient()
  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser()
  if (!sbUser) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 })
  }

  // 2. Toggle global
  const settings = await getSetting().catch(() => null)
  if (!settings?.qrInvitationsEnabled) {
    return NextResponse.json(
      { error: 'Les invitations QR sont actuellement désactivées.' },
      { status: 410 },
    )
  }

  const payload = await getPayload({ config })

  // 3. Fetch user
  const { docs: userDocs } = await payload.find({
    collection: 'utilisateurs',
    where: { supabase_uid: { equals: sbUser.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const user = userDocs[0]
  if (!user) {
    return NextResponse.json({ error: 'Utilisateur introuvable.' }, { status: 404 })
  }

  // 4. Authz
  if (!isSuperAdmin(user) && !isPretre(user) && !isModerateur(user)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 403 })
  }

  // 5. Parse body
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Body JSON invalide.' }, { status: 400 })
  }

  const label = typeof body.label === 'string' ? body.label.trim() : ''
  const paroisse = typeof body.paroisse === 'number' ? body.paroisse : undefined
  const evenement = typeof body.evenement === 'number' ? body.evenement : undefined
  const validFrom = typeof body.validFrom === 'string' ? body.validFrom : undefined
  const validUntil = typeof body.validUntil === 'string' ? body.validUntil : undefined
  const maxUses = typeof body.maxUses === 'number' ? body.maxUses : 100
  const requiresEmailVerification = body.requiresEmailVerification !== false
  const autoFollowParoisse = body.autoFollowParoisse !== false
  const welcomeMessage = typeof body.welcomeMessage === 'string' ? body.welcomeMessage : undefined
  const patronSaintSlug =
    typeof body.patronSaintSlug === 'string' ? body.patronSaintSlug : undefined

  if (!label || !paroisse || !validFrom || !validUntil) {
    return NextResponse.json(
      { error: 'Champs requis manquants : label, paroisse, validFrom, validUntil.' },
      { status: 400 },
    )
  }

  if (maxUses < 1 || maxUses > 500) {
    return NextResponse.json({ error: 'maxUses doit être entre 1 et 500.' }, { status: 400 })
  }

  // 6. Create
  const doc = await payload.create({
    collection: 'invitation-qr-codes',
    data: {
      label,
      paroisse,
      evenement,
      createdBy: user.id,
      validFrom,
      validUntil,
      maxUses,
      requiresEmailVerification,
      autoFollowParoisse,
      welcomeMessage,
      patronSaintSlug,
    } as never,
  })

  logger.info(
    { op: 'qr.created', qrCodeId: doc.id, creatorId: user.id, paroisse, validUntil },
    'qr.created',
  )

  return NextResponse.json(
    {
      id: doc.id,
      code: (doc as unknown as { code: string }).code,
      url: `/i/${(doc as unknown as { code: string }).code}`,
    },
    { status: 201 },
  )
}
