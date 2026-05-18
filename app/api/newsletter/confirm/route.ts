import { type NextRequest, NextResponse } from 'next/server'

import { getPayload } from 'payload'
import config from '@/payload.config'
import { verifyConfirmToken, isTokenExpired, hashEmailForLog } from '@/lib/newsletter/tokens'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const token = searchParams.get('token')
  const email = searchParams.get('email')

  const env = getEnv()
  const siteUrl = env.SITE_URL ?? env.NEXT_PUBLIC_SITE_URL

  if (!token || !email) {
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
    return NextResponse.redirect(`${siteUrl}/newsletter/lien-invalide`)
  }

  if (subscriber.status === 'confirmed') {
    return NextResponse.redirect(`${siteUrl}/newsletter/deja-inscrit`)
  }

  const subscribedAt = new Date(subscriber.subscribedAt)

  if (isTokenExpired(subscribedAt)) {
    return NextResponse.redirect(`${siteUrl}/newsletter/lien-invalide`)
  }

  if (!verifyConfirmToken(token, email.toLowerCase(), subscribedAt)) {
    return NextResponse.redirect(`${siteUrl}/newsletter/lien-invalide`)
  }

  await payload.update({
    collection: 'newsletter-subscribers',
    id: subscriber.id,
    data: {
      status: 'confirmed',
      confirmedAt: new Date().toISOString(),
      confirmationToken: null,
    },
  })

  logger.info({
    msg: 'newsletter.confirmed',
    subscriberId: subscriber.id,
    emailHash: hashEmailForLog(email),
  })

  return NextResponse.redirect(`${siteUrl}/newsletter/confirmation-reussie`)
}
