import type { CollectionConfig } from 'payload'

import { isPretre, isSuperAdmin } from '../lib/payload/access'

export const DigestDeliveries: CollectionConfig = {
  slug: 'digest-deliveries',
  labels: { singular: 'Livraison digest', plural: 'Livraisons digest' },
  admin: {
    useAsTitle: 'messageId',
    defaultColumns: ['run', 'user', 'status', 'sentAt', 'deliveredAt'],
    description: 'Tracking individuel des envois email du digest hebdomadaire.',
  },
  access: {
    read: ({ req: { user } }) => isSuperAdmin(user) || isPretre(user),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  indexes: [
    { fields: ['messageId'], unique: true },
  ],
  fields: [
    {
      name: 'run',
      type: 'relationship',
      relationTo: 'digest-runs',
      required: true,
      index: true,
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      index: true,
    },
    {
      name: 'messageId',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: "ID Resend retourné lors de l'envoi." },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'sent',
      index: true,
      options: [
        { label: 'Envoyé', value: 'sent' },
        { label: 'Livré', value: 'delivered' },
        { label: 'Ouvert', value: 'opened' },
        { label: 'Cliqué', value: 'clicked' },
        { label: 'Rebondi', value: 'bounced' },
        { label: 'Signalé spam', value: 'complained' },
        { label: 'Échec', value: 'failed' },
      ],
    },
    {
      name: 'sentAt',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'deliveredAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'openedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'clickedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'bouncedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'complainedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
  ],
}

export default DigestDeliveries
