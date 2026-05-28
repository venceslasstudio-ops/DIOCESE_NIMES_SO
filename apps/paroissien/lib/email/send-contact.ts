import 'server-only'

import { getEnv } from '@/lib/env'

/**
 * Envoie un e-mail de contact via l'API REST Resend.
 *
 * On évite volontairement l'import du SDK `resend` (≈100 KiB une fois bundlé
 * dans le worker) : un simple `fetch` POST suffit pour notre usage.
 *
 * Retourne `{ skipped: true }` si `RESEND_API_KEY` n'est pas configurée — le
 * formulaire continue son chemin (la soumission n'est pas perdue côté DB ou
 * logs).
 */
export type SendContactInput = {
  to: string
  from?: string
  replyTo?: string
  subject: string
  /** Plaintext (obligatoire — Resend exige `text` OU `html`). */
  text: string
}

export type SendContactResult =
  | { ok: true; id: string }
  | { skipped: true }
  | { ok: false; error: string }

export async function sendContactEmail(input: SendContactInput): Promise<SendContactResult> {
  const env = getEnv()
  if (!env.RESEND_API_KEY) {
    return { skipped: true }
  }

  const from = input.from ?? env.RESEND_FROM_EMAIL ?? 'no-reply@nimes-sud.catholique.fr'

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        ...(input.replyTo ? { reply_to: [input.replyTo] } : {}),
      }),
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => 'unknown')
      // eslint-disable-next-line no-console
      console.error('[paroissien/email] Resend error', res.status, errText)
      return { ok: false, error: `Resend ${res.status}` }
    }

    const data = (await res.json().catch(() => ({}))) as { id?: string }
    return { ok: true, id: data.id ?? 'unknown' }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[paroissien/email] Resend fetch failed', err)
    return { ok: false, error: err instanceof Error ? err.message : 'unknown' }
  }
}
