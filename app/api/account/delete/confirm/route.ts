export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getLogger } from '@/lib/logger'
import { getEnv } from '@/lib/env'
import { verifyDeletionToken } from '@/lib/account/deletion-token'

export async function GET(req: NextRequest) {
  const logger = getLogger({ requestId: 'delete-confirm' })
  const { searchParams } = req.nextUrl
  const token = searchParams.get('t')

  if (!token) {
    return NextResponse.json({ error: 'Token manquant' }, { status: 400 })
  }

  const payload = await getPayload({ config })

  // Vérifier JWT
  let payloadToken: { userId: string; email: string }
  try {
    const secret = getEnv().COOKIE_SIGNING_SECRET
    payloadToken = await verifyDeletionToken(token, secret)
  } catch {
    return NextResponse.json({ error: 'Token invalide ou expiré' }, { status: 410 })
  }

  // Vérifier match avec DB
  const userIdRaw = payloadToken.userId
  const userRes = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [{ id: { equals: userIdRaw } }, { pendingDeletionToken: { equals: token } }],
    },
    limit: 1,
    overrideAccess: true,
  })
  const user = userRes.docs[0] as Record<string, unknown> | undefined
  if (!user) {
    return NextResponse.json({ error: 'Demande introuvable ou déjà traitée' }, { status: 410 })
  }

  // Marquer confirmé + invalider token (mono-usage)
  const now = new Date().toISOString()
  await payload.update({
    collection: 'utilisateurs',
    id: userIdRaw,
    data: {
      deletionConfirmedAt: now,
      pendingDeletionToken: null,
    },
    overrideAccess: true,
  })

  logger.info({ userId: payloadToken.userId }, 'account.deletion.confirmed')

  // Redirect vers page de confirmation
  const base = getEnv().NEXT_PUBLIC_SITE_URL
  return NextResponse.redirect(
    new URL('/parametres/compte/supprimer/confirmer', base || 'http://localhost:3000'),
  )
}
