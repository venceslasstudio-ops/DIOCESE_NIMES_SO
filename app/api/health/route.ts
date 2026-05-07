import { NextResponse } from 'next/server'

import { pingDb } from '@/lib/db/health'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  const db = await pingDb()
  const status = db.ok ? 200 : 503
  // `payload` reflète l'état d'init : si pingDb a échoué dans getPayload(),
  // db.ok=false ET on ne peut pas garantir que Payload est sain.
  const payloadOk = db.ok || !db.error?.includes('Payload')
  return NextResponse.json(
    {
      ok: db.ok,
      timestamp: new Date().toISOString(),
      db,
      payload: payloadOk ? 'ok' : 'error',
    },
    { status },
  )
}
