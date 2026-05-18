import { NextResponse } from 'next/server'

import { getVapidKeys } from '@/lib/push/vapid'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export function GET() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Route désactivée en production' }, { status: 403 })
  }

  try {
    const keys = getVapidKeys()
    // Validation only — envoi réel en story 5.x
    return NextResponse.json({
      ok: true,
      vapidConfigured: true,
      publicKeyPrefix: keys.publicKey.slice(0, 12) + '…',
      subject: keys.subject,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
