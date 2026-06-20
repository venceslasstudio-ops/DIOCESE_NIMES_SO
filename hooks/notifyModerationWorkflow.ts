import { type CollectionAfterChangeHook } from 'payload'
import { logger } from '../lib/logger'
import { sendEmail } from '../lib/email/resend'

type DocRecord = Record<string, unknown>

export const notifyModerationWorkflow: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  const { payload } = req
  // Anti-boucle : skipNotificationHook posé par le dispatcher
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (req?.context?.skipNotificationHook) return

  const d = doc as DocRecord
  const prev = previousDoc as DocRecord

  if (operation === 'update' && d.statut === 'review' && prev.statut === 'draft') {
    try {
      const adminUsers = await payload.find({
        collection: 'utilisateurs',
        where: {
          role: { in: ['super-admin', 'moderateur', 'pretre'] },
        },
      })
      const adminEmails = adminUsers.docs.map((u) => u.email).filter(Boolean)

      if (adminEmails.length > 0) {
        void sendEmail({
          to: adminEmails,
          subject: 'Nouvelle annonce en attente de validation : ' + String(d.titre),
          html: "<p>L'annonce " + String(d.titre) + ' attend votre validation.</p>',
        }).catch((err: unknown) => {
          logger.error({ err, annonceId: d.id }, 'Erreur email modérateur')
        })
      }
    } catch (err: unknown) {
      logger.error({ err, annonceId: d.id }, 'Erreur hook review annonce')
    }
  }

  if (operation === 'update' && d.statut === 'draft' && prev.statut === 'review') {
    try {
      if (d.auteur) {
        const auteur = d.auteur as Record<string, unknown> | string | number
        const auteurId = typeof auteur === 'object' ? auteur.id : auteur
        const user = await payload.findByID({
          collection: 'utilisateurs',
          id: auteurId as string,
        })
        if (user.email) {
          let html = '<p>Votre annonce ' + String(d.titre) + ' a été refusée.</p>'
          const commentaire =
            typeof d.commentaireModeration === 'string' ? d.commentaireModeration : ''
          if (commentaire) {
            html += '<p><strong>Raison :</strong> ' + commentaire + '</p>'
          }
          void sendEmail({
            to: user.email,
            subject: 'Votre annonce a été refusée : ' + String(d.titre),
            html,
          }).catch((err: unknown) => {
            logger.error({ err, annonceId: d.id }, 'Erreur email refus annonce')
          })
        }
      }
    } catch (err: unknown) {
      logger.error({ err, annonceId: d.id }, 'Erreur hook refus annonce')
    }
  }

  // Notification push + in-app via dispatcher (story 5.8)
  // Transition vers published : update draft/review→published OU création
  // directe en published (prêtre/super-admin). previousDoc vaut {} sur create.
  const publishedNow =
    d.statut === 'published' && (operation === 'create' || prev.statut !== 'published')
  if (publishedNow) {
    void import('../lib/notifications/dispatcher')
      .then(({ dispatch }) =>
        dispatch(payload, {
          collection: 'annonces',
          operation,
          doc,
          previousDoc,
        }),
      )
      .catch((err: unknown) => {
        logger.error({ err, annonceId: d.id }, 'Erreur dispatch annonce notification')
      })
  }
}
