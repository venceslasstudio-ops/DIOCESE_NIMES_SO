import { Resend } from 'resend'
import { render } from '@react-email/render'

import { getEnv } from '@/lib/env'
import { NewsletterConfirmEmail } from '@/emails/newsletter-confirm'

export async function sendNewsletterConfirmEmail(params: {
  email: string
  prenom?: string | null
  token: string
  siteUrl: string
}): Promise<void> {
  const env = getEnv()
  if (!env.RESEND_API_KEY) return

  const { email, prenom, token, siteUrl } = params
  const confirmUrl = `${siteUrl}/api/newsletter/confirm?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`
  const unsubscribeUrl = `${siteUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`

  const resend = new Resend(env.RESEND_API_KEY)

  const template = NewsletterConfirmEmail({
    prenom: prenom ?? undefined,
    confirmUrl,
    unsubscribeUrl,
  })
  const html = await render(template)
  const text = await render(template, { plainText: true })

  await resend.emails.send({
    from: env.RESEND_FROM_EMAIL,
    to: email,
    replyTo: env.RESEND_REPLY_TO,
    subject: 'Confirme ton inscription — Paroisse Nîmes Sud-Ouest',
    html,
    text,
    headers: {
      'List-Unsubscribe': `<mailto:unsubscribe@nimes-sud.catholique.fr?subject=unsubscribe>, <${unsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  })
}
