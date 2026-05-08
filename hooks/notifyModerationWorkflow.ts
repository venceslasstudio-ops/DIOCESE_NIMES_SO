import { type CollectionAfterChangeHook } from 'payload'
import { getEnv } from '../lib/env'
import { logger } from '../lib/logger'
import { sendEmail } from '../lib/email/resend'
import { sendAnnonceNotification } from '../lib/notifications/notification-stub'

export const notifyModerationWorkflow: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  operation,
  req: { payload },
}) => {
  if (operation === 'update' && doc.statut === 'review' && previousDoc.statut === 'draft') {
    try {
      const adminUsers = await payload.find({
        collection: 'utilisateurs',
        where: {
          role: { in: ['super-admin', 'moderateur', 'pretre'] }
        }
      })
      const adminEmails = adminUsers.docs.map(u => u.email).filter(Boolean)

      if (adminEmails.length > 0) {
        void sendEmail({
          to: adminEmails,
          subject: "Nouvelle annonce en attente de validation : " + doc.titre,
          html: "<p>L'annonce " + doc.titre + " attend votre validation.</p>",
        }).catch(err => { logger.error({ err, annonceId: doc.id }, 'Erreur email modérateur'); })
      }
    } catch (err) {
      logger.error({ err, annonceId: doc.id }, 'Erreur hook review annonce')
    }
  }

  if (operation === 'update' && doc.statut === 'draft' && previousDoc.statut === 'review') {
    try {
      if (doc.auteur) {
        const auteurId = typeof doc.auteur === 'object' ? doc.auteur.id : doc.auteur
        const user = await payload.findByID({
          collection: 'utilisateurs',
          id: auteurId
        })
        if (user && user.email) {
          let html = "<p>Votre annonce " + doc.titre + " a été refusée.</p>"
          if (doc.commentaireModeration) {
              html += "<p><strong>Raison :</strong> " + doc.commentaireModeration + "</p>"
          }
          void sendEmail({
            to: user.email,
            subject: "Votre annonce a été refusée : " + doc.titre,
            html
          }).catch(err => { logger.error({ err, annonceId: doc.id }, 'Erreur email refus annonce'); })
        }
      }
    } catch (err) {
      logger.error({ err, annonceId: doc.id }, 'Erreur hook refus annonce')
    }
  }

  if (operation === 'update' && doc.statut === 'published' && previousDoc.statut !== 'published') {
    try {
      await sendAnnonceNotification(doc)
    } catch (err) {
      logger.error({ err, annonceId: doc.id }, 'Erreur envoi notification annonce')
    }
  }

  return doc
}
