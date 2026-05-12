import type { CollectionConfig } from 'payload'

import { isModerateur, isPretre, isSuperAdmin } from '../lib/payload/access'
import { generateQrCode } from '../lib/qr/generate-code'

/**
 * InvitationQrCodes — QR codes éphémères pour événements physiques
 * (inauguration, journées portes ouvertes, retraite paroissiale).
 *
 * Story 6.10 — vérification automatique fast-track via scan QR.
 */
export const InvitationQrCodes: CollectionConfig = {
  slug: 'invitation-qr-codes',
  labels: { singular: 'QR Code invitation', plural: 'QR Codes invitations' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: [
      'label',
      'paroisse',
      'validFrom',
      'validUntil',
      'usedCount',
      'maxUses',
      'revoked',
    ],
    description:
      'QR codes éphémères pour événements physiques. Sécurité : fenêtre temporelle, max uses, révocation. Désactivé globalement via Settings → qrInvitationsEnabled.',
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || isPretre(user)) return true
      // createdBy peut lire ses propres QR
      return {
        createdBy: {
          equals: user.id,
        },
      }
    },
    create: ({ req: { user } }) => {
      if (!user) return false
      return isSuperAdmin(user) || isPretre(user) || isModerateur(user)
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user)) return true
      // createdBy peut modifier ses propres QR
      return {
        createdBy: {
          equals: user.id,
        },
      }
    },
    delete: ({ req: { user } }) => isSuperAdmin(user),
  },
  hooks: {
    beforeChange: [
      ({ data, operation }) => {
        if (operation === 'create' && !data.code) {
          return { ...data, code: generateQrCode() }
        }
        return data
      },
    ],
  },
  indexes: [{ fields: ['validUntil', 'revoked'] }],
  fields: [
    {
      name: 'label',
      type: 'text',
      required: true,
      maxLength: 80,
      label: "Label de l'événement",
      admin: { description: 'Ex: "Inauguration NDE — 15 juin 2026"' },
    },
    {
      name: 'code',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Généré automatiquement (192 bits). Ne pas modifier.',
      },
    },
    {
      name: 'paroisse',
      type: 'relationship',
      relationTo: 'paroisses',
      required: true,
      label: 'Paroisse',
    },
    {
      name: 'evenement',
      type: 'relationship',
      relationTo: 'evenements',
      label: 'Événement lié',
      admin: { description: 'Optionnel — lien vers un événement Payload existant.' },
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      label: 'Créé par',
      admin: { readOnly: true },
    },
    {
      name: 'validFrom',
      type: 'date',
      required: true,
      label: 'Valide depuis',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'validUntil',
      type: 'date',
      required: true,
      label: "Valide jusqu'à",
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'maxUses',
      type: 'number',
      defaultValue: 100,
      min: 1,
      max: 500,
      label: "Nombre d'utilisations max",
    },
    {
      name: 'usedCount',
      type: 'number',
      defaultValue: 0,
      label: "Nombre d'utilisations",
      admin: { readOnly: true },
    },
    {
      name: 'requiresEmailVerification',
      type: 'checkbox',
      defaultValue: true,
      label: 'Nécessite un email vérifié',
      admin: {
        description: "Si décoché : l'utilisateur est vérifié directement sans confirmation email.",
      },
    },
    {
      name: 'autoFollowParoisse',
      type: 'checkbox',
      defaultValue: true,
      label: 'Pré-réglage paroisse',
      admin: {
        description: "Si l'utilisateur n'a pas de paroisse principale, l'assigner à celle du QR.",
      },
    },
    {
      name: 'welcomeMessage',
      type: 'textarea',
      maxLength: 500,
      label: 'Message de bienvenue',
      admin: { description: 'Affiché sur la page de scan (500 caractères max).' },
    },
    {
      name: 'patronSaintSlug',
      type: 'text',
      label: "Saint patron de l'événement",
      admin: { description: 'Slug du saint (story 6.2) — affiché en illustration.' },
    },
    {
      name: 'revoked',
      type: 'checkbox',
      defaultValue: false,
      label: 'Révoqué',
    },
    {
      name: 'revokedAt',
      type: 'date',
      label: 'Révoqué le',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'revokedReason',
      type: 'text',
      label: 'Motif de révocation',
    },
  ],
}

export default InvitationQrCodes
