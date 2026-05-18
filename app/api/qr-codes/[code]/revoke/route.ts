import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { createServerClient } from '@/lib/supabase/server'
import { getSetting } from '@/lib/payload/getSettings'
import { isSuperAdmin, isPretre, isModerateur } from '@/lib/payload/access'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/**
 * POST /api/qr-codes/[code]/revoke
 *
 * Story 6.10 — Révoquer un QR code (super-admin, prêtre, ou createdBy).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params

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

  // 4. Fetch QR
  const { docs } = await payload.find({
    collection: 'invitation-qr-codes',
    where: { code: { equals: code } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const qr = docs[0]
  if (!qr) {
    return NextResponse.json({ error: 'QR code introuvable.' }, { status: 404 })
  }

  // 5. Authz
  const canRevoke =
    isSuperAdmin(user) || isPretre(user) || isModerateur(user) || qr.createdBy === user.id
  if (!canRevoke) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 403 })
  }

  // Parse body for reason
  let reason = ''
  try {
    const body: { reason?: string } = await req.json()
    reason = body.reason ?? ''
  } catch {
    /* no body */
  }

  // 6. Revoke
  await payload.update({
    collection: 'invitation-qr-codes',
    id: qr.id,
    data: {
      revoked: true,
      revokedAt: new Date().toISOString(),
      revokedReason: reason || 'Révocation manuelle',
    },
  })

  logger.info(
    { op: 'qr.revoked', qrCodeId: qr.id, by: user.id, reason: reason || 'Révocation manuelle' },
    'qr.revoked',
  )

  return NextResponse.json({ revoked: true })
}
