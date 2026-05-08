import type { CollectionAfterChangeHook } from 'payload'

import { logger } from '@/lib/logger'
import { sendAnnonceNotification } from '@/lib/notifications/notification-stub'
import type { Annonce } from '@/lib/notifications/pending-payload-types'
import { sendEmail } from '@/lib/email/resend'
import { getEnv } from '@/lib/env'

function getAdminAnnonceUrl(annonceId: string | number): string {
  const env = getEnv()
  return `${env.NEXT_PUBLIC_SITE_URL}/admin/collections/annonces/${String(annonceId)}`
}

async function notifyModeratorsReview(
  doc: Annonce,
  payload: Parameters<CollectionAfterChangeHook>[0]['req']['payload'],
): Promise<void> {
  const result = await payload.find({
    collection: 'utilisateurs',
    where: {
      or: [{ role: { equals: 'moderateur' } }, { role: { equals: 'pretre' } }],
    },
    limit: 20,
    depth: 0,
    overrideAccess: true,
  })

  const emails = result.docs
    .map((u) => (u as unknown as { email?: string }).email)
    .filter((e): e is string => typeof e === 'string' && e.length > 0)

  if (emails.length === 0) return

  const adminUrl = getAdminAnnonceUrl(doc.id)

  // Sécurité : on n'inclut pas le contenu Lexical dans l'email (AC sécurité)
  const html = `
    <p>Une annonce est en attente de validation.</p>
    <p><strong>Titre :</strong> ${doc.titre}</p>
    <p><strong>Lien admin :</strong> <a href="${adminUrl}">${adminUrl}</a></p>
    <p>Connectez-vous à l'espace d'administration pour approuver ou refuser cette annonce.</p>
  `.trim()

  await sendEmail({
    to: emails,
    subject: `Annonce en attente de validation : ${doc.titre}`,
    html,
  })
}

async function notifyAuthorRefused(
  doc: Annonce,
  previousDoc: Partial<Annonce>,
  payload: Parameters<CollectionAfterChangeHook>[0]['req']['payload'],
): Promise<void> {
  const auteurId = typeof doc.auteur === 'number' ? doc.auteur : doc.auteur?.id
  if (!auteurId) return

  const auteur = await payload.findByID({
    collection: 'utilisateurs',
    id: auteurId,
    depth: 0,
    overrideAccess: true,
  })

  const email = (auteur as unknown as { email?: string }).email
  if (!email) return

  const raison = doc.commentaireModeration
  const adminUrl = getAdminAnnonceUrl(doc.id)

  const html = `
    <p>Votre annonce <strong>${doc.titre}</strong> a été refusée par un modérateur.</p>
    ${raison ? `<p><strong>Raison :</strong> ${raison}</p>` : ''}
    <p>Vous pouvez la corriger et la soumettre à nouveau : <a href="${adminUrl}">${adminUrl}</a></p>
  `.trim()

  await sendEmail({
    to: email,
    subject: `Annonce refusée : ${doc.titre}`,
    html,
  })
}

export const notifyModerationWorkflow: CollectionAfterChangeHook = ({ doc, previousDoc, req }) => {
  const annonce = doc as Annonce
  const previous = previousDoc as Partial<Annonce>

  const statut = annonce.statut
  const previousStatut = previous.statut

  if (statut === previousStatut) return

  // Soumission en révision → notifier les modérateurs/prêtres (AC-3)
  if (statut === 'review') {
    void req.payload
      .find({
        collection: 'utilisateurs',
        where: { or: [{ role: { equals: 'moderateur' } }, { role: { equals: 'pretre' } }] },
        limit: 20,
        depth: 0,
        overrideAccess: true,
      })
      .then((result) => {
        const emails = result.docs
          .map((u) => (u as unknown as { email?: string }).email)
          .filter((e): e is string => typeof e === 'string' && e.length > 0)
        if (emails.length === 0) return
        const adminUrl = getAdminAnnonceUrl(annonce.id)
        const html = `
          <p>Une annonce est en attente de validation.</p>
          <p><strong>Titre :</strong> ${annonce.titre}</p>
          <p><strong>Lien admin :</strong> <a href="${adminUrl}">${adminUrl}</a></p>
          <p>Connectez-vous à l'espace d'administration pour approuver ou refuser cette annonce.</p>
        `.trim()
        void sendEmail({
          to: emails,
          subject: `Annonce en attente de validation : ${annonce.titre}`,
          html,
        })
      })
      .catch((err: unknown) => {
        logger.error({ err, annonceId: annonce.id }, 'Échec email notification révision')
      })
  }

  // Refus : statut retourne à draft depuis review → notifier l'auteur (AC-6)
  if (statut === 'draft' && previousStatut === 'review') {
    const auteurId = typeof annonce.auteur === 'number' ? annonce.auteur : annonce.auteur?.id
    if (auteurId) {
      void req.payload
        .findByID({
          collection: 'utilisateurs',
          id: auteurId,
          depth: 0,
          overrideAccess: true,
        })
        .then((auteur) => {
          const email = (auteur as unknown as { email?: string }).email
          if (!email) return
          const raison = annonce.commentaireModeration
          const adminUrl = getAdminAnnonceUrl(annonce.id)
          const html = `
            <p>Votre annonce <strong>${annonce.titre}</strong> a été refusée par un modérateur.</p>
            ${raison ? `<p><strong>Raison :</strong> ${raison}</p>` : ''}
            <p>Vous pouvez la corriger et la soumettre à nouveau : <a href="${adminUrl}">${adminUrl}</a></p>
          `.trim()
          void sendEmail({
            to: email,
            subject: `Annonce refusée : ${annonce.titre}`,
            html,
          })
        })
        .catch((err: unknown) => {
          logger.error({ err, annonceId: annonce.id }, 'Échec email notification refus')
        })
    }
  }

  // Publication → notification push (stub Epic 5) (AC-4)
  if (statut === 'published' && previousStatut !== 'published') {
    void sendAnnonceNotification(annonce).catch((err: unknown) => {
      logger.error({ err }, '[STUB] sendAnnonceNotification inattendu')
    })
  }
}

// Exports pour tests unitaires
export { notifyModeratorsReview, notifyAuthorRefused }
