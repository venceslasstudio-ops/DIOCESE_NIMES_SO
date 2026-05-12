import type { CollectionConfig } from 'payload'

import { isModerateur, isSuperAdmin } from '../lib/payload/access'

export const BlockedUsers: CollectionConfig = {
  slug: 'blocked-users',
  admin: {
    useAsTitle: 'blocked',
    defaultColumns: ['user', 'blocked', 'reason', 'createdAt'],
    description: 'Relations de blocage entre utilisateurs (symétrique en lecture).',
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || isModerateur(user)) return true
      return { user: { equals: user.id } }
    },
    create: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || isModerateur(user)) return true
      return { user: { equals: user.id } }
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || isModerateur(user)) return true
      return { user: { equals: user.id } }
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || isModerateur(user)) return true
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
      label: 'Utilisateur',
    },
    {
      name: 'blocked',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      index: true,
      label: 'Utilisateur bloqué',
    },
    {
      name: 'reason',
      type: 'select',
      options: [
        { label: 'Spam', value: 'spam' },
        { label: 'Harcèlement', value: 'harcelement' },
        { label: 'Contenu inapproprié', value: 'contenu_inapproprie' },
        { label: 'Autre', value: 'autre' },
      ],
      label: 'Raison',
    },
    {
      name: 'note',
      type: 'textarea',
      maxLength: 200,
      label: 'Note (optionnel)',
    },
    {
      name: 'createdAt',
      type: 'date',
      label: 'Date de blocage',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
  ],
  indexes: [
    {
      fields: ['user', 'blocked'],
      unique: true,
    },
  ],
}

export default BlockedUsers
