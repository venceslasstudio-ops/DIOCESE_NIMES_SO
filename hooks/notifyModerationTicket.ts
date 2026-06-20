/* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unnecessary-condition */
import { type CollectionAfterChangeHook } from 'payload'
import { getEnv } from '../lib/env'
import { sendEmail } from '../lib/email/resend'
import ModerationTicketNotification from '../emails/moderation-ticket'
import ModerationResultNotification from '../emails/moderation-result'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDoc = Record<string, any>

function strField(doc: AnyDoc, key: string): string {
  const v = doc[key]
  if (typeof v === 'string') return v
  if (typeof v === 'number') return String(v)
  return ''
}

export const notifyModerationTicket: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  const d = doc as AnyDoc

  if (operation === 'create') {
    try {
      const adminUrl = getEnv().NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
      const moderators = await req.payload.find({
        collection: 'utilisateurs',
        where: {
          role: { in: ['super-admin', 'pretre', 'moderateur'] },
        },
        limit: 100,
      })

      const moderatorEmails = (moderators.docs as unknown as AnyDoc[])
        .map((u) => u.email)
        .filter((e): e is string => typeof e === 'string' && e.length > 0)

      if (moderatorEmails.length === 0) return doc

      let publicUrl: string | null = null
      if (strField(d, 'type') === 'annonce') {
        try {
          const targetIdNum = Number(d.targetId)
          if (!isNaN(targetIdNum)) {
            const annonce = (await req.payload.findByID({
              collection: 'annonces',
              id: targetIdNum,
            })) as unknown as AnyDoc
            if (typeof annonce.slug === 'string') {
              publicUrl = `${adminUrl}/annonces/${annonce.slug}`
            }
          }
        } catch (e: unknown) {
          req.payload.logger.warn(
            { err: e, targetId: d.targetId },
            'notifyModerationTicket: annonce publicUrl lookup failed',
          )
        }
      }

      const ticketId = strField(d, 'id')
      const emailElement = ModerationTicketNotification({
        ticketId,
        type: strField(d, 'type'),
        motif: strField(d, 'motif'),
        targetUrl: publicUrl ?? `${adminUrl}/admin/collections/moderation-tickets/${ticketId}`,
      })

      sendEmail({
        to: moderatorEmails,
        subject: `Nouveau signalement : ${strField(d, 'type')} (${strField(d, 'motif')})`,
        react: emailElement,
      }).catch((e: unknown) => {
        req.payload.logger.error({ err: e }, 'notifyModerationTicket: modérateurs email failed')
      })
    } catch (error: unknown) {
      req.payload.logger.error({ err: error }, 'notifyModerationTicket: create notification error')
    }
  }

  if (operation === 'update' && previousDoc) {
    const prev = previousDoc as AnyDoc
    const statusChangedToResolvedOrRejected =
      (d.statut === 'resolu' && prev.statut !== 'resolu') ||
      (d.statut === 'rejete' && prev.statut !== 'rejete')

    if (statusChangedToResolvedOrRejected) {
      try {
        let reporterEmail: string | undefined

        const signalePar = d.signalePar
        const signalateurId: string | number | null =
          signalePar !== null && typeof signalePar === 'object' && 'id' in (signalePar as object)
            ? ((signalePar as AnyDoc).id as string | number)
            : typeof signalePar === 'number' || typeof signalePar === 'string'
              ? signalePar
              : null

        if (signalateurId !== null) {
          const reporter = (await req.payload.findByID({
            collection: 'utilisateurs',
            id: signalateurId,
          })) as unknown as AnyDoc
          reporterEmail = typeof reporter.email === 'string' ? reporter.email : undefined
        }

        if (reporterEmail) {
          // K5 : `noteModerateur` est une note INTERNE (le formulaire de
          // décision la présente comme visible des seuls modérateurs) —
          // elle ne doit jamais partir dans l'email au signaleur.
          const resultElement = ModerationResultNotification({
            statut: strField(d, 'statut'),
            noteModerateur: undefined,
          })

          sendEmail({
            to: [reporterEmail],
            subject: `Suite à votre signalement de ${strField(d, 'type')}`,
            react: resultElement,
          }).catch((e: unknown) => {
            req.payload.logger.error({ err: e }, 'notifyModerationTicket: signalateur email failed')
          })
        }
      } catch (error: unknown) {
        req.payload.logger.error(
          { err: error },
          'notifyModerationTicket: resolution notification error',
        )
      }
    }
  }

  return doc
}
