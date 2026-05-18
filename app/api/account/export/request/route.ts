export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getLogger } from '@/lib/logger'
import { sendEmail } from '@/lib/email/resend'

export async function POST(req: NextRequest) {
  const logger = getLogger({ requestId: 'export-request' })

  // Auth
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  // Rate limit 3/24h
  const rl = await checkKVRateLimit(`export:${String(user.id)}`, 3, 24 * 3600, 'rgpd')
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Trop de demandes — max 3 exports / 24h', retryAfter: rl.retryAfterSeconds },
      { status: 429 },
    )
  }

  // Idempotence : un export < 24h déjà en cours ?
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const existing = await payload.find({
    collection: 'export-jobs' as 'utilisateurs',
    where: {
      and: [
        { user: { equals: user.id } },
        { createdAt: { greater_than_equal: yesterday.toISOString() } },
        { status: { in: ['queued', 'running'] } },
      ],
    },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs.length > 0) {
    const job = existing.docs[0] as unknown as Record<string, unknown>
    return NextResponse.json({ jobId: job.id, status: job.status, etaSeconds: 60 })
  }

  // Créer le job
  const job = (await payload.create({
    collection: 'export-jobs' as 'utilisateurs',
    data: {
      user: user.id,
      status: 'queued',
      createdAt: new Date().toISOString(),
    } as unknown as never,
    overrideAccess: true,
  })) as unknown as Record<string, unknown>

  logger.info({ userId: user.id, jobId: job.id }, 'export.requested')

  // Email queued
  try {
    const { default: ExportQueuedEmail } = await import('@/emails/export-queued')
    const React = await import('react')
    const userEmail = (user as unknown as Record<string, unknown>).email as string | undefined
    if (userEmail) {
      await sendEmail({
        to: userEmail,
        subject: 'Export de tes données en préparation',
        react: React.createElement(ExportQueuedEmail, { jobId: String(job.id) }),
      })
    }
  } catch (err) {
    logger.warn({ userId: user.id, err }, 'export.email.queued.failed')
  }

  return NextResponse.json({ jobId: job.id, status: 'queued', etaSeconds: 60 })
}
