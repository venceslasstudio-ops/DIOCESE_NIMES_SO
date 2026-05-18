import { createHmac, timingSafeEqual } from 'crypto'

import { getPayload } from 'payload'
import config from '@/payload.config'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { hashEmailForLog } from '@/lib/newsletter/tokens'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface ResendWebhookPayload {
  type: string
  data: {
    email_id?: string
    to?: string[]
    from?: string
    subject?: string
    created_at?: string
  }
}

function verifyResendSignature(body: string, signature: string, secret: string): boolean {
  const expected = createHmac('sha256', secret).update(body).digest('hex')
  const sigHex = signature.startsWith('sha256=') ? signature.slice(7) : signature
  if (expected.length !== sigHex.length) return false
  return timingSafeEqual(Buffer.from(expected), Buffer.from(sigHex))
}

export async function POST(req: Request) {
  const env = getEnv()
  const secret = env.RESEND_WEBHOOK_SECRET
  const rawBody = await req.text()

  if (secret) {
    const signature = req.headers.get('resend-signature') ?? ''
    if (!verifyResendSignature(rawBody, signature, secret)) {
      logger.warn({ msg: 'webhook.resend.invalid_signature' })
      return Response.json({ error: 'Invalid signature' }, { status: 401 })
    }
  }

  let event: ResendWebhookPayload
  try {
    event = JSON.parse(rawBody) as ResendWebhookPayload
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const messageId = event.data.email_id
  const recipientEmail = event.data.to?.[0]?.toLowerCase()

  const payload = await getPayload({ config })

  // ─── Digest delivery events — identifiés par messageId ─────────────────────
  if (messageId && isDigestEvent(event.type)) {
    const handled = await handleDigestDeliveryEvent(payload, event.type, messageId)
    if (handled) return Response.json({ ok: true })
  }

  // ─── Newsletter subscriber events ───────────────────────────────────────────
  if (!recipientEmail) return Response.json({ ok: true })

  if (event.type === 'email.bounced') {
    const result = await payload.find({
      collection: 'newsletter-subscribers',
      where: { email: { equals: recipientEmail } },
      limit: 1,
    })
    const subscriber = result.docs[0]
    if (subscriber && subscriber.status !== 'bounced') {
      await payload.update({
        collection: 'newsletter-subscribers',
        id: subscriber.id,
        data: {
          status: 'bounced',
          bouncedAt: new Date().toISOString(),
          lastEmailBouncedAt: new Date().toISOString(),
        },
      })
      logger.info({
        msg: 'newsletter.bounce',
        subscriberId: subscriber.id,
        emailHash: hashEmailForLog(recipientEmail),
      })
    }
    return Response.json({ ok: true })
  }

  if (event.type === 'email.complained') {
    const result = await payload.find({
      collection: 'newsletter-subscribers',
      where: { email: { equals: recipientEmail } },
      limit: 1,
    })
    const subscriber = result.docs[0]
    if (subscriber && subscriber.status !== 'unsubscribed') {
      await payload.update({
        collection: 'newsletter-subscribers',
        id: subscriber.id,
        data: { status: 'unsubscribed', unsubscribedAt: new Date().toISOString() },
      })
      logger.info({
        msg: 'newsletter.complained',
        subscriberId: subscriber.id,
        emailHash: hashEmailForLog(recipientEmail),
      })
    }
    return Response.json({ ok: true })
  }

  if (event.type === 'email.delivered') {
    const result = await payload.find({
      collection: 'newsletter-subscribers',
      where: { email: { equals: recipientEmail } },
      limit: 1,
    })
    const subscriber = result.docs[0]
    if (subscriber) {
      await payload.update({
        collection: 'newsletter-subscribers',
        id: subscriber.id,
        data: { lastEmailSentAt: new Date().toISOString() },
      })
    }
    return Response.json({ ok: true })
  }

  if (event.type === 'email.opened') {
    const result = await payload.find({
      collection: 'newsletter-subscribers',
      where: { email: { equals: recipientEmail } },
      limit: 1,
    })
    const subscriber = result.docs[0]
    if (subscriber) {
      await payload.update({
        collection: 'newsletter-subscribers',
        id: subscriber.id,
        data: { lastEmailOpenedAt: new Date().toISOString() },
      })
    }
    return Response.json({ ok: true })
  }

  return Response.json({ ok: true })
}

// ─── Digest delivery helpers ─────────────────────────────────────────────────

function isDigestEvent(type: string): boolean {
  return [
    'email.delivered',
    'email.opened',
    'email.clicked',
    'email.bounced',
    'email.complained',
  ].includes(type)
}

/** Returns true if a matching DigestDelivery was found and handled. */
async function handleDigestDeliveryEvent(
  payload: Awaited<ReturnType<typeof getPayload>>,
  eventType: string,
  messageId: string,
): Promise<boolean> {
  const result = await payload.find({
    collection: 'digest-deliveries',
    where: { messageId: { equals: messageId } },
    limit: 1,
    depth: 1,
  })

  const delivery = result.docs[0]
  if (!delivery) return false

  const now = new Date().toISOString()

  switch (eventType) {
    case 'email.delivered':
      await payload.update({
        collection: 'digest-deliveries',
        id: delivery.id,
        data: { status: 'delivered', deliveredAt: now },
      })
      logger.info({ msg: 'digest.delivered', messageId, userId: getUserId(delivery.user) })
      break

    case 'email.opened':
      await payload.update({
        collection: 'digest-deliveries',
        id: delivery.id,
        data: { status: 'opened', openedAt: now },
      })
      logger.info({ msg: 'digest.opened', messageId, userId: getUserId(delivery.user) })
      break

    case 'email.clicked':
      await payload.update({
        collection: 'digest-deliveries',
        id: delivery.id,
        data: { status: 'clicked', clickedAt: now },
      })
      break

    case 'email.bounced':
      await payload.update({
        collection: 'digest-deliveries',
        id: delivery.id,
        data: { status: 'bounced', bouncedAt: now },
      })
      logger.info({ msg: 'digest.bounced', messageId, userId: getUserId(delivery.user) })
      await handleDigestBounce(payload, delivery.user)
      break

    case 'email.complained':
      await payload.update({
        collection: 'digest-deliveries',
        id: delivery.id,
        data: { status: 'complained', complainedAt: now },
      })
      logger.info({ msg: 'digest.complained', messageId, userId: getUserId(delivery.user) })
      await handleDigestComplaint(payload, delivery.user)
      break
  }

  return true
}

function getUserId(user: unknown): number | undefined {
  if (typeof user === 'number') return user
  if (user && typeof user === 'object' && 'id' in user) return (user as { id: number }).id
  return undefined
}

async function handleDigestBounce(
  payload: Awaited<ReturnType<typeof getPayload>>,
  user: unknown,
): Promise<void> {
  const userId = getUserId(user)
  if (!userId) return
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 3_600_000).toISOString()

  const { totalDocs: recentBounces } = await payload.count({
    collection: 'digest-deliveries',
    where: {
      and: [
        { user: { equals: userId } },
        { status: { equals: 'bounced' } },
        { bouncedAt: { greater_than: thirtyDaysAgo } },
      ],
    },
  })

  if (recentBounces >= 2) {
    const existing = await payload.findByID({ collection: 'utilisateurs', id: userId, depth: 0 })
    const prefs = ((existing as { notifPrefs?: unknown }).notifPrefs ?? {}) as Record<
      string,
      unknown
    >
    const digestEmail = (prefs.digestEmail ?? {}) as Record<string, unknown>
    await payload.update({
      collection: 'utilisateurs',
      id: userId,
      data: {
        emailDigestOptIn: false,
        notifPrefs: { ...prefs, digestEmail: { ...digestEmail, enabled: false } },
      },
      context: { skipNotificationHook: true },
    })
    logger.info({ userId }, 'digest.auto_disable_bounce')
  }
}

async function handleDigestComplaint(
  payload: Awaited<ReturnType<typeof getPayload>>,
  user: unknown,
): Promise<void> {
  const userId = getUserId(user)
  if (!userId) return
  const existing = await payload.findByID({ collection: 'utilisateurs', id: userId, depth: 0 })
  const prefs = ((existing as { notifPrefs?: unknown }).notifPrefs ?? {}) as Record<string, unknown>
  const digestEmail = (prefs.digestEmail ?? {}) as Record<string, unknown>
  await payload.update({
    collection: 'utilisateurs',
    id: userId,
    data: {
      emailDigestOptIn: false,
      notifPrefs: { ...prefs, digestEmail: { ...digestEmail, enabled: false } },
    },
    context: { skipNotificationHook: true },
  })
  logger.info({ userId }, 'digest.auto_disable_complaint')
}
