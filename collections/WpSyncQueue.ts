import type { CollectionConfig } from 'payload'
import { isSuperAdmin } from '../lib/payload/access'

export const WpSyncQueue: CollectionConfig = {
  slug: 'wp-sync-queue',
  labels: { singular: 'Tentative WP Sync', plural: "File d'attente WP Sync" },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['sourceCollection', 'sourceDocId', 'status', 'httpStatus', 'createdAt'],
    description: 'Historique immuable des tentatives de synchronisation WordPress.',
  },
  access: {
    read: ({ req: { user } }) => isSuperAdmin(user),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  timestamps: true,
  fields: [
    {
      name: 'sourceCollection',
      type: 'select',
      required: true,
      options: [
        { label: 'Annonces', value: 'annonces' },
        { label: 'Événements', value: 'evenements' },
        { label: 'Homélies', value: 'homelies' },
      ],
    },
    { name: 'sourceDocId', type: 'text', required: true },
    { name: 'attemptNumber', type: 'number', required: true, min: 1 },
    {
      name: 'status',
      type: 'select',
      required: true,
      options: [
        { label: 'Succès', value: 'success' },
        { label: 'Échec', value: 'failure' },
        { label: 'Ignoré', value: 'skipped' },
      ],
    },
    { name: 'httpStatus', type: 'number' },
    { name: 'requestPayload', type: 'json' },
    { name: 'responsePayload', type: 'json' },
    { name: 'errorMessage', type: 'text' },
    { name: 'durationMs', type: 'number', required: true, min: 0 },
  ],
}

export default WpSyncQueue
