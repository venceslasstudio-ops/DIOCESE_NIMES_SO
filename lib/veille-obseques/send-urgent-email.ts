import { sendEmail } from '../email/resend'
import { logger } from '../logger'

import type { UrgentContactInput } from './schema'

export async function sendUrgentEmail(
  data: UrgentContactInput,
  toEmail: string,
): Promise<{ id: string }> {
  const log = logger.child({ route: 'sendUrgentEmail', to: toEmail })

  const subject = `[URGENT — Obsèques] Contact de ${data.nom}`

  const text = `Contact urgent — Veille obsèques

Nom : ${data.nom}
Téléphone : ${data.telephone}

${data.message ? `Message :\n${data.message}\n` : ''}
---
Envoyé depuis la veille obsèques nimes-sud.catholique.fr
`

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>${subject}</title>
</head>
<body style="font-family: system-ui, sans-serif; line-height:1.6; color:#1a1a1a; max-width:600px; margin:0 auto; padding:24px;">
  <h1 style="font-size:20px; color:#b45309; margin-bottom:16px;">Contact urgent — Veille obsèques</h1>
  <p><strong>Nom :</strong> ${escapeHtml(data.nom)}</p>
  <p><strong>Téléphone :</strong> ${escapeHtml(data.telephone)}</p>
  ${data.message ? `<p><strong>Message :</strong></p><p style="white-space:pre-wrap;">${escapeHtml(data.message)}</p>` : ''}
  <hr style="border:none; border-top:1px solid #e5e7eb; margin:24px 0;">
  <p style="font-size:12px; color:#6b7280;">Envoyé depuis la veille obsèques nimes-sud.catholique.fr</p>
</body>
</html>`

  try {
    const result = await sendEmail({
      from: 'Veille obsèques <ne-pas-repondre@nimes-sud.catholique.fr>',
      to: toEmail,
      subject,
      replyTo: undefined,
      html,
      text,
    })
    log.info({ id: result.id }, 'veille-obseques.email.sent')
    return result
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err)
    log.error({ err: errorMessage }, 'veille-obseques.email.failed')
    throw err
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
