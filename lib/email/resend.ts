import type { ReactElement } from 'react'
import { Resend } from 'resend'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

let _resend: Resend | null = null

export function getResendClient(): Resend {
  if (_resend) return _resend
  const { RESEND_API_KEY } = getEnv()
  if (!RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY manquante — configurez la variable dans votre .env')
  }
  _resend = new Resend(RESEND_API_KEY)
  return _resend
}

export type SendEmailOptions = {
  to: string | string[]
  subject: string
  from?: string
  replyTo?: string
  headers?: Record<string, string>
} & (
  | { react: ReactElement; html?: never; text?: never }
  | { html: string; react?: never; text?: never }
  | { text: string; react?: never; html?: never }
  | { html: string; text: string; react?: never }
)

const MAX_ATTEMPTS = 3

export async function sendEmail(options: SendEmailOptions): Promise<{ id: string }> {
  const env = getEnv()
  const client = getResendClient()
  const log = logger.child({ route: 'sendEmail', subject: options.subject })

  const base = {
    from: options.from ?? env.RESEND_FROM_EMAIL,
    to: options.to,
    subject: options.subject,
    replyTo: options.replyTo ?? env.RESEND_REPLY_TO,
    ...(options.headers ? { headers: options.headers } : {}),
  }

  let payload: Parameters<typeof client.emails.send>[0]

  if ('react' in options && options.react) {
    payload = { ...base, react: options.react }
  } else if ('html' in options && options.html && 'text' in options && options.text) {
    payload = { ...base, html: options.html, text: options.text }
  } else if ('html' in options && options.html) {
    payload = { ...base, html: options.html }
  } else if ('text' in options && options.text) {
    payload = { ...base, text: options.text }
  } else {
    throw new Error('sendEmail : fournissez react, html ou text')
  }

  let lastError: Error | undefined

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const { data, error } = await client.emails.send(payload)
      if (error) throw new Error(`Resend — envoi échoué : ${error.message}`)
      log.info({ id: data.id, attempt }, 'email envoyé')
      return { id: data.id }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err))
      log.warn({ attempt, err: lastError.message }, 'sendEmail tentative échouée')
      if (attempt < MAX_ATTEMPTS) {
        await new Promise<void>((resolve) => setTimeout(resolve, attempt * 300))
      }
    }
  }

  log.error({ err: lastError?.message }, 'sendEmail échec définitif après 3 tentatives')
  throw lastError ?? new Error('sendEmail : erreur inconnue')
}
