export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getLogger } from '@/lib/logger'
import { sendEmail } from '@/lib/email/resend'

export async function POST(req: NextRequest) {
  const logger = getLogger({ requestId: 'delete-cancel' })

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  // Récupérer l'email avant le clear
  const userEmail = (user as unknown as Record<string, unknown>).email as string | undefined

  await payload.update({
    collection: 'utilisateurs',
    id: user.id,
    data: {
      deletionRequestedAt: null,
      pendingDeletionAt: null,
      pendingDeletionToken: null,
      deletionConfirmedAt: null,
    },
    overrideAccess: true,
  })

  logger.info({ userId: user.id }, 'account.deletion.cancelled')

  // Email confirmation annulation
  try {
    if (userEmail) {
      const { default: DeletionCancelledEmail } = await import('@/emails/deletion-cancelled')
      const React = await import('react')
      await sendEmail({
        to: userEmail,
        subject: 'Suppression annulée',
        react: React.createElement(DeletionCancelledEmail),
      })
    }
  } catch (err) {
    logger.warn({ userId: user.id, err }, 'account.deletion.email.cancelled.failed')
  }

  return NextResponse.json({ ok: true })
}
