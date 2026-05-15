import type { CollectionConfig } from 'payload'

import { isModerateur, isPretre, isSuperAdmin } from '../lib/payload/access'

export const DigestRuns: CollectionConfig = {
  slug: 'digest-runs',
  labels: { singular: 'Run de digest', plural: 'Runs de digest' },
  admin: {
    useAsTitle: 'weekISO',
    defaultColumns: [
      'weekISO',
      'status',
      'recipientsCount',
      'successCount',
      'errorCount',
      'updatedAt',
    ],
    description: 'Runs hebdomadaires du digest email : composition, validation et suivi d’envoi.',
  },
  access: {
    read: ({ req: { user } }) => isSuperAdmin(user) || isPretre(user) || isModerateur(user),
    create: ({ req: { user } }) => isSuperAdmin(user),
    update: ({ req: { user } }) => isSuperAdmin(user),
    delete: () => false,
  },
  indexes: [{ fields: ['weekISO'], unique: true }],
  fields: [
    {
      name: 'weekISO',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Semaine ISO du digest, par exemple 2026-W19.' },
    },
    {
      name: 'composedAt',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'validatedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'sentAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'composing',
      index: true,
      options: [
        { label: 'Composition', value: 'composing' },
        { label: 'En attente de validation', value: 'awaiting_validation' },
        { label: 'Validé', value: 'validated' },
        { label: 'Envoi en cours', value: 'sending' },
        { label: 'Envoyé', value: 'sent' },
        { label: 'Annulé', value: 'cancelled' },
        { label: 'Erreur', value: 'error' },
      ],
    },
    {
      name: 'validatedBy',
      type: 'relationship',
      relationTo: 'utilisateurs',
      filterOptions: { role: { in: ['super-admin', 'pretre'] } },
    },
    {
      name: 'cancelledBy',
      type: 'relationship',
      relationTo: 'utilisateurs',
      filterOptions: { role: { in: ['super-admin', 'pretre'] } },
    },
    {
      name: 'cancelledReason',
      type: 'textarea',
      maxLength: 1000,
    },
    {
      name: 'recipientsCount',
      type: 'number',
      required: true,
      defaultValue: 0,
      min: 0,
    },
    {
      name: 'errorCount',
      type: 'number',
      required: true,
      defaultValue: 0,
      min: 0,
    },
    {
      name: 'successCount',
      type: 'number',
      required: true,
      defaultValue: 0,
      min: 0,
    },
    {
      name: 'previewSnapshot',
      type: 'json',
    },
    {
      name: 'errorSummary',
      type: 'json',
      admin: { description: "Top 10 des raisons d'erreur lors de l'envoi (reason → count)." },
    },
    {
      name: 'pilotRecipientIds',
      type: 'array',
      fields: [
        {
          name: 'userId',
          type: 'number',
          required: true,
          min: 1,
        },
      ],
    },
  ],
}

export default DigestRuns
