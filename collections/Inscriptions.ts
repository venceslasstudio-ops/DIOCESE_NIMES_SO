import type { CollectionConfig } from 'payload'
import { isSuperAdmin, isStaff } from '../lib/payload/access'

export const Inscriptions: CollectionConfig = {
  slug: 'inscriptions',
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['evenement', 'utilisateur', 'adultes', 'enfants', 'statut', 'createdAt'],
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      const role = (user as unknown as { role: string }).role
      if (['super-admin', 'pretre', 'moderateur'].includes(role)) return true
      return { utilisateur: { equals: user.id } }
    },
    create: ({ req: { user } }) => {
      if (!user) return false
      const role = (user as unknown as { role: string }).role
      return isStaff(user) || role === 'utilisateur-verifie'
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user)) return true
      return { utilisateur: { equals: user.id } }
    },
    delete: ({ req: { user } }) => isSuperAdmin(user),
  },
  hooks: {
    beforeChange: [
      async ({ data, req, operation }) => {
        if (operation === 'create' && data.statut === 'active') {
          const { payload } = req
          const existing = await payload.find({
            collection: 'inscriptions',
            where: {
              and: [
                { evenement: { equals: data.evenement } },
                { utilisateur: { equals: data.utilisateur } },
                { statut: { equals: 'active' } },
              ],
            },
            limit: 1,
          })
          if (existing.totalDocs > 0) {
            throw new Error('Cet utilisateur a déjà une inscription active pour cet événement.')
          }
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'evenement',
      type: 'relationship',
      relationTo: 'evenements',
      required: true,
      index: true,
    },
    {
      name: 'utilisateur',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      index: true,
    },
    {
      name: 'adultes',
      type: 'number',
      required: true,
      min: 1,
      max: 20,
    },
    {
      name: 'enfants',
      type: 'number',
      defaultValue: 0,
      min: 0,
      max: 20,
    },
    {
      name: 'statut',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Annulée', value: 'annulee' },
      ],
      index: true,
    },
  ],
}
