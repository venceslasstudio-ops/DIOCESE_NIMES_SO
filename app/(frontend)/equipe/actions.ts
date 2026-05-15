'use server'

import { sendEmail } from '@/lib/email/resend'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export interface ContactEquipeResult {
  ok: boolean
  error?: string
}

/**
 * Server Action — envoie un message à la paroisse via Resend.
 * L'expéditeur réel est masqué : le destinataire (staff paroisse) reçoit
 * l'email générique de la paroisse. Privacy stricte : aucune coordonnée
 * personnelle (email, téléphone) du destinataire (membre EAP) n'est exposée.
 */
export async function sendContactEquipe(formData: FormData): Promise<ContactEquipeResult> {
  const sujet = (formData.get('sujet') as string | null)?.trim() ?? ''
  const message = (formData.get('message') as string | null)?.trim() ?? ''
  const destinataireNom = (formData.get('destinataireNom') as string | null)?.trim() ?? ''
  const destinataireSlug = (formData.get('destinataireSlug') as string | null)?.trim() ?? ''

  if (!message || message.length < 5) {
    return { ok: false, error: 'Le message est trop court.' }
  }
  if (message.length > 2000) {
    return { ok: false, error: 'Message trop long (2000 caractères max).' }
  }

  const env = getEnv()
  const to = env.RESEND_REPLY_TO // email générique paroisse — jamais l'email perso

  try {
    await sendEmail({
      to,
      subject: sujet || `Message pour ${destinataireNom} — Nîmes Sud-Ouest`,
      text: [
        `Message reçu via le formulaire de contact de l'équipe pastorale.`,
        `Destinataire souhaité : ${destinataireNom} (${destinataireSlug})`,
        ``,
        message,
        ``,
        `— Envoyé depuis paroisse-nimes-sudouest.fr/equipe/${destinataireSlug}`,
      ].join('\n'),
    })
    return { ok: true }
  } catch (err) {
    logger.error({ err, destinataireSlug }, 'equipe.contact_send_fail')
    return { ok: false, error: 'Envoi échoué. Réessayez plus tard.' }
  }
}
