import type { CollectionConfig } from 'payload'

import { isSuperAdmin } from '../lib/payload/access'

export const ExportJobs: CollectionConfig = {
  slug: 'export-jobs',
  labels: { singular: "Job d'export RGPD", plural: "Jobs d'export RGPD" },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['user', 'status', 'createdAt', 'completedAt', 'expiresAt'],
    description:
      'Exports de données personnelles (RGPD article 15/20) — bucket privé, signed URL 24h.',
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user)) return true
      return { user: { equals: user.id } }
    },
    create: () => false, // créés uniquement par l'API interne
    update: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user)) return true
      return { user: { equals: user.id } }
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user)) return true
      return { user: { equals: user.id } }
    },
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'queued',
      options: [
        { label: 'En file', value: 'queued' },
        { label: 'En cours', value: 'running' },
        { label: 'Prêt', value: 'ready' },
        { label: 'Échec', value: 'failed' },
        { label: 'Expiré', value: 'expired' },
      ],
    },
    {
      name: 'storageKey',
      type: 'text',
      admin: { description: "Path Supabase Storage du ZIP (bucket 'exports')." },
    },
    {
      name: 'downloadUrl',
      type: 'text',
      admin: { description: 'Signed URL temporaire (24h).' },
    },
    {
      name: 'sizeBytes',
      type: 'number',
      admin: { description: 'Taille du ZIP en octets.' },
    },
    {
      name: 'createdAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'completedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'expiresAt',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Date après laquelle le ZIP est supprimé (createdAt + 7j).',
      },
    },
    {
      name: 'errorMessage',
      type: 'text',
      admin: { description: 'Message en cas de status failed.' },
    },
  ],
}

export default ExportJobs
