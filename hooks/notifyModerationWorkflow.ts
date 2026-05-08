import { CollectionAfterChangeHook } from 'payload'
import { getEnv } from '../lib/env'
import { getLogger } from '../lib/logger'
import { sendEmail } from '../lib/email/resend'
import { ModerationTicketNotification } from '../emails/moderation-ticket'
import { ModerationResultNotification } from '../emails/moderation-result'

const logger = getLogger('moderation-hooks')

export const notifyModerationWorkflow: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  operation,
  req: { payload },
}) => {
  // Envoi email modérateur à la création
  if (operation === 'create') {
    try {
      const env = getEnv()
      const targetUrl = doc.type === 'annonce' 
        ? `https://nimes-sud.catholique.fr/communaute/annonces/${doc.targetId}`
        : `https://nimes-sud.catholique.fr/admin/collections/commentaires/${doc.targetId}`

      // We send to a general moderation email, or dynamically to users with 'moderateur' role
      // For simplicity here, assuming a generic admin email from settings or env
      // Alternatively, we could query users where role === 'moderateur'
      
      const adminUsers = await payload.find({
        collection: 'utilisateurs',
        where: {
          role: { in: ['super-admin', 'moderateur'] }
        }
      })
      
      const adminEmails = adminUsers.docs.map(u => u.email).filter(Boolean)

      if (adminEmails.length > 0) {
        // Fire and forget
        void sendEmail({
          to: adminEmails as string[],
          subject: `Nouveau signalement de modération : ${doc.type}`,
          react: ModerationTicketNotification({
            type: doc.type,
            motif: doc.motif,
            ticketId: doc.id as string,
            targetUrl
          })
        }).catch(err => logger.error({ err, ticketId: doc.id }, 'Erreur email modérateur'))
      }
    } catch (err) {
      logger.error({ err, ticketId: doc.id }, 'Erreur hook création moderation ticket')
    }
  }

  // Envoi email utilisateur quand résolu ou rejeté
  if (operation === 'update' && previousDoc) {
    if (
      (doc.statut === 'resolu' || doc.statut === 'rejete') &&
      previousDoc.statut !== doc.statut
    ) {
      try {
        let userEmail = null
        
        // The relationship might be populated or just an ID
        if (typeof doc.signalePar === 'object' && doc.signalePar?.email) {
          userEmail = doc.signalePar.email
        } else if (doc.signalePar) {
          const user = await payload.findByID({
            collection: 'utilisateurs',
            id: typeof doc.signalePar === 'object' ? doc.signalePar.id : doc.signalePar
          })
          if (user && user.email) {
            userEmail = user.email
          }
        }

        if (userEmail) {
          void sendEmail({
            to: userEmail,
            subject: 'Suite à votre signalement de modération',
            react: ModerationResultNotification({
              statut: doc.statut,
              noteModerateur: doc.noteModerateur
            })
          }).catch(err => logger.error({ err, ticketId: doc.id }, 'Erreur email utilisateur signalement'))
        }
      } catch (err) {
        logger.error({ err, ticketId: doc.id }, 'Erreur hook update moderation ticket')
      }
    }
  }

  return doc
}
