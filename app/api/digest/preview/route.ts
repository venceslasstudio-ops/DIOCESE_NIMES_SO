import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import {
  composeDigest,
  currentWeekISO,
  type DigestPayload,
} from '@/lib/notifications/compose-digest'
import { digestRecipientFromUser } from '@/lib/notifications/digest-recipients'
import { renderDigest } from '@/lib/notifications/render-digest'
import { logger } from '@/lib/logger'

const RATE_LIMIT = { limit: 30, windowSeconds: 60, prefix: 'digest_preview' }

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user || !['super-admin', 'pretre'].includes(user.role)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401, headers: noStore() })
  }

  const rateLimit = await checkKVRateLimit(
    String(user.id),
    RATE_LIMIT.limit,
    RATE_LIMIT.windowSeconds,
    RATE_LIMIT.prefix,
  )
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Trop de requêtes. Réessayez plus tard.' },
      {
        status: 429,
        headers: { ...noStore(), 'Retry-After': String(rateLimit.retryAfterSeconds) },
      },
    )
  }

  let body: { weekISO?: string; recipientId?: number } = {}
  try {
    const parsed = await req.json()
    body = isPreviewBody(parsed) ? parsed : {}
  } catch {
    body = {}
  }

  const weekISO = typeof body.weekISO === 'string' ? body.weekISO : currentWeekISO()
  const recipientId =
    typeof body.recipientId === 'number' && Number.isFinite(body.recipientId)
      ? body.recipientId
      : user.id

  try {
    const payload = await getPayload({ config })
    const digestPayload = payload as unknown as DigestPayload
    const recipientDoc = await findUser(payload as unknown as PreviewPayload, recipientId)
    if (!recipientDoc) {
      return NextResponse.json(
        { error: 'Destinataire introuvable' },
        { status: 404, headers: noStore() },
      )
    }

    const recipient = digestRecipientFromUser(recipientDoc, { requireOptIn: false })
    if (!recipient) {
      return NextResponse.json(
        { error: 'Destinataire invalide' },
        { status: 422, headers: noStore() },
      )
    }

    const snapshot = await composeDigest(digestPayload, weekISO)
    const rendered = await renderDigest(snapshot, recipient)

    return NextResponse.json(
      {
        subject: rendered.subject,
        preheader: rendered.preheader,
        html: rendered.html,
        text: rendered.text,
        recipientPreview: {
          id: recipient.id,
          email: recipient.email,
          firstName: recipient.firstName,
          paroissePrincipaleSlug: recipient.paroissePrincipaleSlug,
          followedParoisseSlugs: recipient.followedParoisseSlugs,
        },
      },
      { headers: noStore() },
    )
  } catch (err) {
    logger.error({ err, op: 'digest.preview', userId: user.id, weekISO }, 'digest.preview failed')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500, headers: noStore() })
  }
}

interface PreviewPayload {
  find: (args: Record<string, unknown>) => Promise<{ docs: unknown[] }>
}

function isPreviewBody(value: unknown): value is { weekISO?: string; recipientId?: number } {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    (record.weekISO === undefined || typeof record.weekISO === 'string') &&
    (record.recipientId === undefined || typeof record.recipientId === 'number')
  )
}

async function findUser(payload: PreviewPayload, id: number) {
  const result = await payload.find({
    collection: 'utilisateurs',
    where: { id: { equals: id } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  return result.docs[0] ?? null
}

function noStore(): Record<string, string> {
  return { 'Cache-Control': 'private, no-store' }
}
