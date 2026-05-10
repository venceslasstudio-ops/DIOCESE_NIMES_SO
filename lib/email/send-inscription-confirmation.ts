import { render } from '@react-email/render'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { getBranding } from '@/lib/payload/getBranding'
import { getResendClient } from '@/lib/email/resend'
import { checkAndIncrementResendQuota } from '@/lib/email/resend-quota'
import { generateCancelToken } from '@/lib/email/cancel-token'
import InscriptionEvenementEmail from '@/lib/email/templates/inscription-evenement'
import type { Evenement, Inscription } from '@/payload-types'

interface SendInscriptionConfirmationParams {
  userEmail: string
  userName: string
  evenement: Evenement
  inscription: Inscription
  baseUrl: string
}

export async function sendInscriptionConfirmation(
  params: SendInscriptionConfirmationParams,
): Promise<void> {
  const log = logger.child({ op: 'email.sent', type: 'inscription' })
  const start = Date.now()

  try {
    const quotaOk = await checkAndIncrementResendQuota()
    if (!quotaOk) {
      logger.warn(
        { op: 'email.skipped', reason: 'daily_quota', evenementId: params.evenement.id },
        'quota Resend atteint — email non envoyé',
      )
      return
    }

    const cancelToken = await generateCancelToken(
      params.inscription.id,
      typeof params.inscription.utilisateur === 'number'
        ? String(params.inscription.utilisateur)
        : String(params.inscription.utilisateur.id),
    )
    const cancelLink = `${params.baseUrl}/api/inscription/cancel/${cancelToken}`

    const firstParoisse = params.evenement.paroisses[0]
    const paroisseNom =
      (firstParoisse && typeof firstParoisse === 'object' && 'nom' in firstParoisse
        ? firstParoisse.nom
        : 'Paroisses Nîmes Sud-Ouest') || 'Paroisses Nîmes Sud-Ouest'

    const evenementSlug = params.evenement.slug ?? String(params.evenement.id)

    let logoUrl: string | null = null
    try {
      const branding = await getBranding()
      logoUrl = branding.logoMainUrl ?? null
    } catch {
      // Logo optionnel — ne pas bloquer l'email si branding inaccessible
    }

    const reactElement = InscriptionEvenementEmail({
      userName: params.userName,
      evenementTitre: params.evenement.titre,
      evenementSlug,
      evenementDateDebut: params.evenement.dateDebut,
      evenementLieu: params.evenement.lieu,
      adultes: params.inscription.adultes,
      enfants: params.inscription.enfants,
      paroisseNom,
      cancelLink,
      baseUrl: params.baseUrl,
      logoUrl,
    })

    const [html, text] = await Promise.all([
      render(reactElement),
      render(reactElement, { plainText: true }),
    ])

    const client = getResendClient()
    const { data, error } = await client.emails.send({
      from: `Paroisses Nîmes Sud-Ouest <${getEnv().RESEND_FROM_EMAIL}>`,
      to: params.userEmail,
      subject: `Confirmation d'inscription — ${params.evenement.titre}`,
      html,
      text,
    })

    if (error) {
      throw new Error(`Resend — envoi échoué : ${error.message}`)
    }

    log.info(
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      { evenementId: params.evenement.id, emailId: data?.id, durationMs: Date.now() - start },
      'email inscription envoyé',
    )
  } catch (err) {
    const errMessage = err instanceof Error ? err.message : String(err)
    logger.error(
      { op: 'email.failed', evenementId: params.evenement.id, errMessage },
      'échec envoi email inscription',
    )
    // Ne pas throw — fire-and-forget
  }
}
