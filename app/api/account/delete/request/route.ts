export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getLogger } from '@/lib/logger'
import { signDeletionToken } from '@/lib/account/deletion-token'
import { sendEmail } from '@/lib/email/resend'

const requestSchema = {
  confirmEmail: (v: unknown) => typeof v === 'string' && v.includes('@'),
  reason: (v: unknown) =>
    v === undefined || ['unused', 'privacy', 'duplicate', 'autre'].includes(v as string),
  feedback: (v: unknown) => v === undefined || (typeof v === 'string' && v.length <= 500),
}

export async function POST(req: NextRequest) {
  const logger = getLogger({ requestId: 'delete-request' })

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  // Rate limit 1/24h
  const rl = await checkKVRateLimit(`delete-req:${String(user.id)}`, 1, 24 * 3600, 'rgpd')
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Trop de demandes — max 1 suppression / 24h', retryAfter: rl.retryAfterSeconds },
      { status: 429 },
    )
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Body JSON invalide' }, { status: 400 })
  }

  // Validation email
  if (!requestSchema.confirmEmail(body.confirmEmail)) {
    return NextResponse.json({ error: 'Email de confirmation invalide' }, { status: 400 })
  }
  const userEmail = (user as unknown as Record<string, unknown>).email as string
  if (body.confirmEmail !== userEmail) {
    return NextResponse.json({ error: "L'email ne correspond pas" }, { status: 400 })
  }

  // Refus super-admin
  const userRole = (user as unknown as Record<string, unknown>).role as string
  if (userRole === 'super-admin') {
    return NextResponse.json(
      { error: 'Un super-admin doit transférer son rôle avant suppression' },
      { status: 422 },
    )
  }

  // Vérifier si demande déjà en cours
  const existingToken = (user as unknown as Record<string, unknown>).pendingDeletionToken as
    | string
    | null
  if (existingToken) {
    return NextResponse.json(
      { error: 'Une demande de suppression est déjà en cours. Vérifie tes emails ou annule-la.' },
      { status: 409 },
    )
  }

  // Générer token
  const { COOKIE_SIGNING_SECRET } = process.env
  if (!COOKIE_SIGNING_SECRET) {
    return NextResponse.json({ error: 'Configuration serveur incomplète' }, { status: 500 })
  }
  const token = await signDeletionToken(String(user.id), userEmail, COOKIE_SIGNING_SECRET)

  const now = new Date()
  const pendingDeletionAt = new Date(now.getTime() + 30 * 24 * 3600 * 1000) // +30j

  await payload.update({
    collection: 'utilisateurs',
    id: user.id,
    data: {
      deletionRequestedAt: now.toISOString(),
      pendingDeletionAt: pendingDeletionAt.toISOString(),
      pendingDeletionToken: token,
      deletionConfirmedAt: null,
    },
    overrideAccess: true,
  })

  logger.info({ userId: user.id, reason: body.reason }, 'account.deletion.requested')

  // Email confirmation
  try {
    const { default: DeletionConfirmationEmail } = await import('@/emails/deletion-confirmation')
    const React = await import('react')
    await sendEmail({
      to: userEmail,
      subject: 'Confirmation de suppression du compte',
      react: React.createElement(DeletionConfirmationEmail, { token }),
    })
  } catch (err) {
    logger.warn({ userId: user.id, err }, 'account.deletion.email.confirmation.failed')
  }

  return NextResponse.json({ pendingDeletionAt: pendingDeletionAt.toISOString() })
}
