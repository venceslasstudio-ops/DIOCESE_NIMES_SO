import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'

import { isModerateur, isSuperAdmin } from '../lib/payload/access'

export type NotificationType =
  | 'annonce'
  | 'homelie'
  | 'evenement'
  | 'mission'
  | 'intention'
  | 'commentaire'
  | 'message'
  | 'vie-paroisse'
  | 'moderation'
  | 'systeme'

function notificationGroupKey(type: string, meta: unknown): string {
  const metadata = meta && typeof meta === 'object' ? (meta as Record<string, unknown>) : {}
  const paroisseSlug = typeof metadata.paroisseSlug === 'string' ? metadata.paroisseSlug : 'all'
  const refId =
    typeof metadata.refId === 'string' || typeof metadata.refId === 'number'
      ? String(metadata.refId)
      : 'new'
  return `${type}-${paroisseSlug}-${refId}`
}

const setDerivedNotificationFields: CollectionBeforeChangeHook = ({ data }) => {
  const type = typeof data.type === 'string' ? data.type : 'systeme'
  data.groupKey ??= notificationGroupKey(type, data.meta)
  if (data.read === true && !data.readAt) {
    data.readAt = new Date().toISOString()
  }
  return data
}

export const Notifications: CollectionConfig = {
  slug: 'notifications',
  labels: { singular: 'Notification', plural: 'Notifications' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['user', 'type', 'title', 'read', 'createdAt'],
    description: 'Notifications in-app des utilisateurs. Créées uniquement par le système.',
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || isModerateur(user)) return true
      // Owner only
      return {
        user: {
          equals: user.id,
        },
      }
    },
    create: ({ req }) => {
      // System only — req.context injected by createNotification helper
      const context = req.context as Record<string, unknown> | undefined
      return context?.systemCreate === true
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || isModerateur(user)) return true
      // Owner only
      return {
        user: {
          equals: user.id,
        },
      }
    },
    delete: ({ req: { user } }) => isSuperAdmin(user),
  },
  indexes: [
    { fields: ['user', 'read', 'createdAt'] },
  ],
  hooks: {
    beforeChange: [setDerivedNotificationFields],
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Destinataire de la notification.',
      },
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
      options: [
        { label: 'Annonce', value: 'annonce' },
        { label: 'Homélie', value: 'homelie' },
        { label: 'Événement', value: 'evenement' },
        { label: 'Mission', value: 'mission' },
        { label: 'Intention', value: 'intention' },
        { label: 'Commentaire', value: 'commentaire' },
        { label: 'Message', value: 'message' },
        { label: 'Vie paroissiale', value: 'vie-paroisse' },
        { label: 'Modération', value: 'moderation' },
        { label: 'Système', value: 'systeme' },
      ],
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      maxLength: 80,
      admin: {
        readOnly: true,
        description: 'Titre court (≤ 80 car).',
      },
    },
    {
      name: 'body',
      type: 'text',
      maxLength: 200,
      admin: {
        readOnly: true,
        description: 'Corps optionnel (≤ 200 car).',
      },
    },
    {
      name: 'url',
      type: 'text',
      required: true,
      admin: {
        readOnly: true,
        description: 'Chemin relatif (ex: /annonces/slug).',
      },
    },
    {
      name: 'imageUrl',
      type: 'text',
      admin: {
        readOnly: true,
        description: 'URL image optionnelle.',
      },
    },
    {
      name: 'read',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Lu par le destinataire ?',
      },
    },
    {
      name: 'readAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'groupKey',
      type: 'text',
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Clé de groupage UI calculée automatiquement.',
      },
    },
    {
      name: 'meta',
      type: 'json',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Métadonnées (refId, paroisseSlug, auteurId…).',
      },
    },
    {
      name: 'deliveredVia',
      type: 'json',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Canaux de livraison { push, email }.',
      },
    },
  ],
}

export default Notifications
