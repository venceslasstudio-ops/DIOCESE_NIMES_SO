import type { GlobalConfig } from 'payload'
import { isSuperAdmin } from '../lib/payload/access'

/**
 * Global singleton : flag d'état pour le broadcast email de mise à jour légale.
 * - pendingBroadcast : true quand un bump major a été détecté (positionné par hook).
 * - broadcastCompleted : true quand le cron a terminé d'envoyer tous les emails.
 * - affectedDocs : liste des docs concernés (cgu, confidentialite, mentions-legales).
 * - targetVersion : version cible du bump.
 */
export const LegalRevocationFlag: GlobalConfig = {
  slug: 'legal-revocation-flag',
  label: 'Flag — Mise à jour légale',
  access: {
    read: () => true,
    update: ({ req: { user } }) => isSuperAdmin(user),
  },
  admin: {
    description:
      'État du broadcast email suite à un bump major des CGU/Confidentialité. Géré automatiquement par les hooks et le cron.',
  },
  fields: [
    {
      name: 'pendingBroadcast',
      type: 'checkbox',
      defaultValue: false,
      label: 'Broadcast en attente',
      admin: {
        description: 'Positionné automatiquement par hook lors d’un bump major.',
      },
    },
    {
      name: 'broadcastCompleted',
      type: 'checkbox',
      defaultValue: false,
      label: 'Broadcast terminé',
      admin: {
        description: 'Marqué comme true par le cron une fois tous les emails envoyés.',
      },
    },
    {
      name: 'affectedDocs',
      type: 'array',
      label: 'Documents concernés',
      admin: { readOnly: true },
      fields: [
        {
          name: 'doc',
          type: 'text',
          label: 'Document',
        },
      ],
    },
    {
      name: 'targetVersion',
      type: 'text',
      label: 'Version cible',
    },
    {
      name: 'bumpedAt',
      type: 'date',
      label: 'Date du bump',
      admin: { readOnly: true },
    },
    {
      name: 'notes',
      type: 'textarea',
      label: 'Notes admin',
    },
  ],
}

export default LegalRevocationFlag
