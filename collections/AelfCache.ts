import type { CollectionConfig } from 'payload';
import { isSuperAdmin } from '../lib/payload/access';

export const AelfCache: CollectionConfig = {
  slug: 'aelf-cache',
  labels: {
    singular: 'Cache AELF',
    plural: 'Caches AELF',
  },
  admin: {
    useAsTitle: 'date',
    group: 'Système',
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => isSuperAdmin(user),
    update: ({ req: { user } }) => isSuperAdmin(user),
    delete: ({ req: { user } }) => isSuperAdmin(user),
  },
  fields: [
    {
      name: 'date',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        description: 'Date au format YYYY-MM-DD',
      },
    },
    {
      name: 'donnees',
      type: 'json',
      required: true,
      admin: {
        description: 'Réponse JSON complète de l\'API AELF',
      },
    },
  ],
};
