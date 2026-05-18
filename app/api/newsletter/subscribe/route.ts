import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { getPayload } from 'payload'
import config from '@/payload.config'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { makeConfirmToken, hashIp, hashEmailForLog } from '@/lib/newsletter/tokens'
import { sendNewsletterConfirmEmail } from '@/lib/newsletter/send-confirm'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const CONSENT_VERSION = '2026-05-v1'

const bodySchema = z.object({
  email: z.email(),
  prenom: z.string().max(60).optional(),
  paroisseSlug: z.string().optional(),
  source: z.enum([
    'iOS install prompt',
    'page newsletter',
    'footer signup',
    'inscription compte',
    'admin',
  ]),
  consentChecked: z.literal(true, { message: 'Le consentement est obligatoire.' }),
  website_url: z.string().optional(),
})

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  )
}

export async function POST(req: NextRequest) {
  const body: unknown = await req.json().catch(() => null)
  if (!body) {
    return NextResponse.json({ error: 'Corps invalide.' }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Données invalides.' },
      { status: 422 },
    )
  }

  const { email, prenom, paroisseSlug, source, website_url } = parsed.data

  // Honeypot silencieux — répondre 200 pour ne pas signaler aux bots
  if (website_url) {
    logger.warn({ msg: 'newsletter.honeypot_triggered', ipHash: hashIp(getClientIp(req)) })
    return NextResponse.json({ ok: true, action: 'created' })
  }

  // Rate-limit IP : 5 req / 10 min
  const ip = getClientIp(req)
  const ipHash = hashIp(ip)
  const rl = await checkKVRateLimit(ipHash, 5, 600, 'nl_sub')
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Trop de tentatives. Réessaie dans quelques minutes.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rl.retryAfterSeconds) },
      },
    )
  }

  const env = getEnv()
  const siteUrl = env.SITE_URL ?? env.NEXT_PUBLIC_SITE_URL
  const payload = await getPayload({ config })

  // Résoudre l'ID de la paroisse si slug fourni
  let paroissePrincipaleId: number | undefined
  if (paroisseSlug) {
    const paroisses = await payload.find({
      collection: 'paroisses',
      where: { slug: { equals: paroisseSlug } },
      limit: 1,
    })
    const paroisse = paroisses.docs[0]
    if (paroisse) paroissePrincipaleId = paroisse.id
  }

  // Chercher abonné existant (case-insensitive)
  const existing = await payload.find({
    collection: 'newsletter-subscribers',
    where: { email: { equals: email.toLowerCase() } },
    limit: 1,
  })

  const subscriber = existing.docs[0]

  if (subscriber) {
    if (subscriber.status === 'confirmed') {
      return NextResponse.json({ ok: true, action: 'already_subscribed' })
    }

    if (subscriber.status === 'bounced') {
      return NextResponse.json({ error: 'Cet email semble invalide.' }, { status: 422 })
    }

    // pending_confirmation ou unsubscribed → rate-limit resend : 1/min
    const rlResend = await checkKVRateLimit(ipHash, 1, 60, 'nl_resend')
    if (!rlResend.allowed) {
      return NextResponse.json(
        { error: 'Un email vient déjà d’être envoyé. Attends une minute.' },
        { status: 429, headers: { 'Retry-After': String(rlResend.retryAfterSeconds) } },
      )
    }

    const subscribedAt = new Date()
    const token = makeConfirmToken(email.toLowerCase(), subscribedAt)

    await payload.update({
      collection: 'newsletter-subscribers',
      id: subscriber.id,
      data: {
        status: 'pending_confirmation',
        confirmationToken: token,
        subscribedAt: subscribedAt.toISOString(),
        consentVersion: CONSENT_VERSION,
        ipHash,
        source,
        ...(paroissePrincipaleId ? { paroissePrincipale: paroissePrincipaleId } : {}),
      },
    })

    await sendNewsletterConfirmEmail({ email: email.toLowerCase(), prenom, token, siteUrl })

    const action = subscriber.status === 'unsubscribed' ? 'reactivated' : 'resent'
    logger.info({ msg: 'newsletter.subscribe', source, action, paroisseSlug: paroisseSlug ?? null })
    return NextResponse.json({ ok: true, action })
  }

  // Nouveau subscriber
  const subscribedAt = new Date()
  const token = makeConfirmToken(email.toLowerCase(), subscribedAt)

  try {
    await payload.create({
      collection: 'newsletter-subscribers',
      data: {
        email: email.toLowerCase(),
        prenom,
        status: 'pending_confirmation',
        confirmationToken: token,
        source,
        consentVersion: CONSENT_VERSION,
        ipHash,
        subscribedAt: subscribedAt.toISOString(),
        ...(paroissePrincipaleId ? { paroissePrincipale: paroissePrincipaleId } : {}),
      },
    })
  } catch (err) {
    // Contrainte unique violée (race condition) → traiter comme already_subscribed
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('unique') || msg.includes('duplicate') || msg.includes('already exists')) {
      return NextResponse.json({ ok: true, action: 'already_subscribed' })
    }
    throw err
  }

  await sendNewsletterConfirmEmail({ email: email.toLowerCase(), prenom, token, siteUrl })

  logger.info({
    msg: 'newsletter.subscribe',
    source,
    action: 'created',
    emailHash: hashEmailForLog(email),
    paroisseSlug: paroisseSlug ?? null,
  })

  return NextResponse.json({ ok: true, action: 'created' })
}
