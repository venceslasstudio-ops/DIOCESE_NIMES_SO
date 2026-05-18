import { type NextRequest, NextResponse } from 'next/server'

import { getPayload } from 'payload'
import config from '@/payload.config'
import { verifyConfirmToken, hashEmailForLog } from '@/lib/newsletter/tokens'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

// RFC 8058 — 1-click unsubscribe (Gmail/Yahoo/Outlook bouton natif)
// Pas de confirmation utilisateur — applique directement.
export async function POST(req: NextRequest) {
  // RFC 8058 : le body est form-urlencoded avec "List-Unsubscribe=One-Click"
  const form = await req.formData().catch(() => null)

  // Certains clients envoient token+email en query params (header List-Unsubscribe URL)
  const { searchParams } = new URL(req.url)
  const rawToken = form?.get('token')
  const rawEmail = form?.get('email')
  const token = (typeof rawToken === 'string' ? rawToken : null) ?? searchParams.get('token')
  const email = (typeof rawEmail === 'string' ? rawEmail : null) ?? searchParams.get('email')

  if (!token || !email) {
    return new NextResponse(null, { status: 400 })
  }

  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'newsletter-subscribers',
    where: { email: { equals: email.toLowerCase() } },
    limit: 1,
  })

  const subscriber = result.docs[0]
  if (!subscriber) {
    return new NextResponse(null, { status: 200 })
  }

  const subscribedAt = new Date(subscriber.subscribedAt)
  if (!verifyConfirmToken(token, email.toLowerCase(), subscribedAt)) {
    return new NextResponse(null, { status: 400 })
  }

  if (subscriber.status !== 'unsubscribed') {
    await payload.update({
      collection: 'newsletter-subscribers',
      id: subscriber.id,
      data: {
        status: 'unsubscribed',
        unsubscribedAt: new Date().toISOString(),
      },
    })
    logger.info({
      msg: 'newsletter.unsubscribe',
      subscriberId: subscriber.id,
      source: 'one-click',
      emailHash: hashEmailForLog(email),
    })
  }

  return new NextResponse(null, { status: 200 })
}
