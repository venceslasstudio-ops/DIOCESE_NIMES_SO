import { type NextRequest, NextResponse } from 'next/server'

import { getPayload } from 'payload'
import config from '@/payload.config'
import { verifyConfirmToken, hashEmailForLog } from '@/lib/newsletter/tokens'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

function getSiteUrl() {
  const env = getEnv()
  return env.SITE_URL ?? env.NEXT_PUBLIC_SITE_URL
}

async function applyUnsubscribe(subscriberId: number, emailHash: string) {
  const payload = await getPayload({ config })
  await payload.update({
    collection: 'newsletter-subscribers',
    id: subscriberId,
    data: {
      status: 'unsubscribed',
      unsubscribedAt: new Date().toISOString(),
    },
  })
  logger.info({ msg: 'newsletter.unsubscribe', subscriberId, emailHash })
}

// GET — page de confirmation 1-click (CASL/CAN-SPAM)
export function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const token = searchParams.get('token')
  const email = searchParams.get('email')
  const siteUrl = getSiteUrl()

  if (!token || !email) {
    return NextResponse.redirect(`${siteUrl}/newsletter/lien-invalide`)
  }

  // Redirige vers la page de confirmation qui propose le bouton POST
  const confirmPage = `${siteUrl}/newsletter/desabonnement?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`
  return NextResponse.redirect(confirmPage)
}

// POST — applique le désabonnement.
// Retourne JSON quand Accept: application/json (appelé depuis fetch),
// sinon redirect (soumission native de formulaire).
export async function POST(req: NextRequest) {
  const siteUrl = getSiteUrl()
  const wantsJson = req.headers.get('accept')?.includes('application/json') ?? false

  let token: string | null = null
  let email: string | null = null

  const contentType = req.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    const body = (await req.json().catch(() => null)) as { token?: string; email?: string } | null
    token = body?.token ?? null
    email = body?.email ?? null
  } else {
    const form = await req.formData().catch(() => null)
    const rawToken = form?.get('token')
    const rawEmail = form?.get('email')
    token = typeof rawToken === 'string' ? rawToken : null
    email = typeof rawEmail === 'string' ? rawEmail : null
  }

  if (!token || !email) {
    if (wantsJson) return NextResponse.json({ ok: false, error: 'Lien invalide.' }, { status: 400 })
    return NextResponse.redirect(`${siteUrl}/newsletter/lien-invalide`)
  }

  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'newsletter-subscribers',
    where: { email: { equals: email.toLowerCase() } },
    limit: 1,
  })

  const subscriber = result.docs[0]
  if (!subscriber) {
    if (wantsJson) return NextResponse.json({ ok: true })
    return NextResponse.redirect(`${siteUrl}/newsletter/desabonne`)
  }

  const subscribedAt = new Date(subscriber.subscribedAt)
  if (!verifyConfirmToken(token, email.toLowerCase(), subscribedAt)) {
    if (wantsJson)
      return NextResponse.json({ ok: false, error: 'Lien invalide ou expiré.' }, { status: 400 })
    return NextResponse.redirect(`${siteUrl}/newsletter/lien-invalide`)
  }

  await applyUnsubscribe(subscriber.id, hashEmailForLog(email))

  if (wantsJson) return NextResponse.json({ ok: true })
  return NextResponse.redirect(`${siteUrl}/newsletter/desabonne`)
}
