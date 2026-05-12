import type { CollectionConfig } from 'payload'
import { isSuperAdmin } from '../lib/payload/access'

export const CalendarTokens: CollectionConfig = {
  slug: 'calendar-tokens',
  labels: { singular: 'Token calendrier', plural: 'Tokens calendrier' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['user', 'label', 'token', 'revoked', 'createdAt'],
    description: 'Tokens privés pour abonnement iCal personnalisé.',
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user)) return true
      return { user: { equals: user.id } }
    },
    create: ({ req: { user } }) => {
      if (!user) return false
      return true
    },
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
  indexes: [{ fields: ['token'], unique: true }, { fields: ['user', 'revoked'] }],
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      index: true,
      admin: { readOnly: true },
    },
    {
      name: 'token',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Token url-safe 32 caractères (entropie 192 bits).',
      },
    },
    {
      name: 'label',
      type: 'text',
      maxLength: 60,
      admin: { description: 'Ex: "Mon agenda paroissial"' },
    },
    {
      name: 'sources',
      type: 'json',
      admin: {
        description: 'Configuration des sources (paroisses, types, liturgique, inscriptions).',
      },
    },
    {
      name: 'lastAccessedAt',
      type: 'date',
      admin: {
        readOnly: true,
        description: 'Dernier fetch du flux .ics (debounced 1h).',
      },
    },
    {
      name: 'revoked',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: { description: 'Révoqué ? Le token devient 404 immédiatement.' },
    },
    {
      name: 'revokedAt',
      type: 'date',
      admin: {
        readOnly: true,
        description: 'Date de révocation (soft delete, cleanup après 30j).',
      },
    },
  ],
}

export default CalendarTokens
