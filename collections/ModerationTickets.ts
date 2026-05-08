import { type CollectionConfig } from 'payload'
import { isSuperAdmin, isPretre, isModerateur } from '../lib/payload/access'
import { AuditLogAfterChange } from '../lib/audit/log-transition'
import { notifyModerationTicket } from '../hooks/notifyModerationTicket'
import sanitizeHtml from 'sanitize-html'

// Composite index (signalePar, targetId) for anti-doublon 24h query performance.
// Applied via supabase/migrations/20260508_moderation_tickets_composite_idx.sql
// — Payload does not generate this automatically.

export const ModerationTickets: CollectionConfig = {
  slug: 'moderation-tickets',
  labels: {
    singular: 'Ticket de modération',
    plural: 'Tickets de modération',
  },
  admin: {
    useAsTitle: 'targetId',
    defaultColumns: ['type', 'statut', 'motif', 'signalePar', 'createdAt'],
    group: 'Modération',
    listSearchableFields: ['targetId', 'details', 'noteModerateur'],
    description: 'Signalements déposés par les utilisateurs. Triés par date décroissante.',
  },
  access: {
    create: ({ req: { user } }) => !!user,
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || isPretre(user) || isModerateur(user)) return true
      return { signalePar: { equals: user.id } }
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      return isSuperAdmin(user) || isPretre(user) || isModerateur(user)
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      return isSuperAdmin(user)
    },
  },
  hooks: {
    beforeChange: [
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (({
        data,
        req,
        operation,
        originalDoc,
      }: {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data: any
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        req: any
        operation: string
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        originalDoc?: any
      }) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        if (operation === 'update' && req.user && data && originalDoc) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
          const newStatut: unknown = data.statut
          // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
          const oldStatut: unknown = originalDoc.statut
          if (newStatut && newStatut !== oldStatut) {
            if (newStatut === 'resolu' || newStatut === 'rejete' || newStatut === 'en_traitement') {
              // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
              if (!originalDoc.traitePar) {
                // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment
                data.traitePar = req.user.id
              }
            }
          }
        }
        return data as unknown
      }) as never,
    ],
    afterChange: [notifyModerationTicket, AuditLogAfterChange as never],
  },
  fields: [
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'Commentaire', value: 'commentaire' },
        { label: 'Annonce', value: 'annonce' },
      ],
      required: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'targetId',
      type: 'text',
      required: true,
      index: true,
      admin: {
        description: "ID de l'annonce (Payload int) ou ID du commentaire (Supabase UUID)",
      },
    },
    {
      name: 'motif',
      type: 'select',
      options: [
        { label: 'Inapproprié', value: 'inapproprie' },
        { label: 'Spam', value: 'spam' },
        { label: 'Hors-sujet', value: 'hors_sujet' },
        { label: 'Faux profil', value: 'faux_profil' },
        { label: 'Autre', value: 'autre' },
      ],
      required: true,
    },
    {
      name: 'details',
      type: 'textarea',
      maxLength: 500,
    },
    {
      name: 'signalePar',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'statut',
      type: 'select',
      options: [
        { label: 'En attente', value: 'en_attente' },
        { label: 'En traitement', value: 'en_traitement' },
        { label: 'Résolu', value: 'resolu' },
        { label: 'Rejeté', value: 'rejete' },
      ],
      defaultValue: 'en_attente',
      required: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'noteModerateur',
      type: 'textarea',
      maxLength: 1000,
      admin: {
        description:
          "Visible uniquement par les modérateurs. Envoyé à l'auteur du signalement si résolu/rejeté.",
      },
      access: {
        read: ({ req: { user } }) =>
          !!(user && (isSuperAdmin(user) || isPretre(user) || isModerateur(user))),
        update: ({ req: { user } }) =>
          !!(user && (isSuperAdmin(user) || isPretre(user) || isModerateur(user))),
        create: ({ req: { user } }) =>
          !!(user && (isSuperAdmin(user) || isPretre(user) || isModerateur(user))),
      },
      hooks: {
        beforeChange: [
          (({ value }: { value: unknown }) => {
            if (typeof value === 'string') {
              return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} })
            }
            return value
          }) as never,
        ],
      },
    },
    {
      name: 'traitePar',
      type: 'relationship',
      relationTo: 'utilisateurs',
      access: {
        update: ({ req: { user } }) =>
          !!(user && (isSuperAdmin(user) || isPretre(user) || isModerateur(user))),
        create: () => false,
      },
      admin: {
        position: 'sidebar',
        description: 'Auto-assigné au premier modérateur qui prend en charge le ticket.',
        readOnly: true,
      },
    },
  ],
}
