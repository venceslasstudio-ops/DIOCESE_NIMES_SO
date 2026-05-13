import type { Field } from 'payload'

export const wpSyncedField: Field = {
  name: 'wpSynced',
  type: 'group',
  admin: { position: 'sidebar', readOnly: true },
  fields: [
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'En attente', value: 'pending' },
        { label: 'Synchronisé', value: 'synced' },
        { label: 'Échec', value: 'failed' },
        { label: 'Ignoré', value: 'skipped' },
        { label: 'Désactivé', value: 'disabled' },
      ],
    },
    { name: 'wpPostId', type: 'text' },
    { name: 'wpUrl', type: 'text' },
    { name: 'lastAttemptAt', type: 'date' },
    { name: 'lastError', type: 'text' },
    { name: 'attemptCount', type: 'number', defaultValue: 0, min: 0 },
    { name: 'syncedAt', type: 'date' },
  ],
}
