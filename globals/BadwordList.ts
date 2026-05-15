import type { GlobalConfig } from 'payload'
import { revalidateTag } from 'next/cache'

import { canModerate } from '../lib/payload/access'
import { invalidateBadwordCache } from '../lib/moderation/get-badword-list'

export const BadwordList: GlobalConfig = {
  slug: 'bad-word-list',
  label: 'Filtre mots interdits',
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      return canModerate(user) || user.role === 'super-admin' || user.role === 'pretre'
    }, // Block public access. Internal backend bypasses this by using req.payload.findGlobal
    update: ({ req: { user } }) => canModerate(user),
  },
  admin: {
    description:
      'Configuration du filtre automatique de mots interdits pour les commentaires et annonces.',
  },
  hooks: {
    afterChange: [
      () => {
        try {
          invalidateBadwordCache()
          revalidateTag('badwords')
        } catch {
          // no-op hors requêtes Next.js (ex: CLI / migration)
        }
      },
    ],
  },
  fields: [
    {
      name: 'actif',
      type: 'checkbox',
      label: 'Filtre automatique activé',
      defaultValue: true,
      admin: {
        description:
          'Si décoché, les contenus ne seront plus passés par le filtre de mots interdits.',
      },
    },
    {
      name: 'tester',
      type: 'ui',
      admin: {
        components: {
          Field: '@/components/admin/BadwordTester',
        },
      },
    },
    {
      name: 'mots',
      type: 'array',
      label: 'Mots interdits',
      admin: {
        description:
          'Chaque mot sera testé avec toutes ses variantes (accents, espaces). Utilisez des mots au singulier, en minuscules.',
      },
      fields: [
        {
          name: 'mot',
          type: 'text',
          required: true,
          hooks: {
            beforeValidate: [
              ({ value }: { value?: unknown }) => {
                // Normalize casing for the bad word
                if (typeof value === 'string') {
                  return value
                    .toLowerCase()
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                }
                return value as string
              },
            ],
          },
        },
      ],
    },
  ],
}

export default BadwordList
