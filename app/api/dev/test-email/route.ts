import { NextResponse } from 'next/server'

import { getEnv } from '@/lib/env'
import { sendEmail } from '@/lib/email/resend'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Route désactivée en production' }, { status: 403 })
  }

  try {
    const result = await sendEmail({
      to: getEnv().SEED_ADMIN_EMAIL ?? 'test@example.com',
      subject: '[DEV] Test email — Paroisse Nîmes Sud-Ouest',
      html: `
        <h1>Email de test</h1>
        <p>Si vous recevez cet email, Resend est correctement configuré.</p>
        <p><strong>Timestamp :</strong> ${new Date().toISOString()}</p>
      `,
    })
    return NextResponse.json({ ok: true, id: result.id })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
