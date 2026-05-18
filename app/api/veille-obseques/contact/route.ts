import { NextResponse } from 'next/server'
import { createHash } from 'crypto'

import { urgentContactSchema } from '../../../../lib/veille-obseques/schema'
import { getVeilleObsequesContact } from '../../../../lib/veille-obseques/get-contact'
import { sendUrgentEmail } from '../../../../lib/veille-obseques/send-urgent-email'
import { checkKVRateLimit } from '../../../../lib/rate-limit/kv'
import { logger } from '../../../../lib/logger'

export const dynamic = 'force-dynamic'

function hashIp(ip: string): string {
  return createHash('sha256').update(ip).digest('hex')
}

export async function POST(request: Request) {
  const log = logger.child({ route: '/api/veille-obseques/contact' })

  const ipRaw = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const ip = hashIp(ipRaw)

  // Rate limit (3 requêtes / heure)
  const limit = await checkKVRateLimit(ipRaw, 3, 3600, 'vo-contact')
  if (!limit.allowed) {
    log.warn({ ip }, 'veille-obseques.rate-limit.hit')
    return NextResponse.redirect(
      new URL('/veille-obseques?error=rate_limit#formulaire', request.url),
      { status: 303 },
    )
  }

  let body: FormData
  try {
    body = await request.formData()
  } catch {
    return NextResponse.redirect(
      new URL('/veille-obseques?error=invalid#formulaire', request.url),
      { status: 303 },
    )
  }

  const raw = {
    nom: body.get('nom') ?? undefined,
    telephone: body.get('telephone') ?? undefined,
    message: body.get('message') ?? undefined,
    _website: body.get('_website') ?? undefined,
  }

  const parsed = urgentContactSchema.safeParse(raw)
  if (!parsed.success) {
    const error = parsed.error.issues.map((e) => e.message).join(' ')
    const encoded = encodeURIComponent(error.slice(0, 200))
    return NextResponse.redirect(
      new URL(`/veille-obseques?error=${encoded}#formulaire`, request.url),
      { status: 303 },
    )
  }

  // Honeypot — silent 200, pas de signal au bot
  if (parsed.data._website && parsed.data._website.length > 0) {
    log.warn({ ip }, 'veille-obseques.honeypot.triggered')
    return NextResponse.redirect(
      new URL('/veille-obseques?submitted=1#confirmation', request.url),
      { status: 303 },
    )
  }

  const contact = await getVeilleObsequesContact()

  try {
    const result = await sendUrgentEmail(parsed.data, contact.email)
    log.info({ id: result.id }, 'veille-obseques.email.sent')
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    log.error({ err: msg }, 'veille-obseques.email.failed')
    return NextResponse.redirect(
      new URL('/veille-obseques?error=email_failed#formulaire', request.url),
      { status: 303 },
    )
  }

  log.info({ nom: parsed.data.nom, ip }, 'obseques.urgent-contact-submitted')

  return NextResponse.redirect(new URL('/veille-obseques?submitted=1#confirmation', request.url), {
    status: 303,
  })
}
