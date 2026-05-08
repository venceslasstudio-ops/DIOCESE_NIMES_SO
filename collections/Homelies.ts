import type { CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

import {
  homelieCreate,
  homelieRead,
  homelieUpdateDelete,
} from '../lib/payload/access-homelies'
import { validateParoisseContrib } from '../hooks/validateParoisseContrib'
import { autoSlugHomelie } from '../hooks/autoSlugHomelie'

export const Homelies: CollectionConfig = {
  slug: 'homelies',
  labels: { singular: 'Homélie', plural: 'Homélies' },
  admin: {
    useAsTitle: 'titre',
    defaultColumns: ['titre', 'pretre', 'date', 'paroisse', 'updatedAt'],
    description: 'Homélies enregistrées (audio + transcription).',
  },
  access: {
    read: homelieRead,
    create: homelieCreate,
    update: homelieUpdateDelete,
    delete: homelieUpdateDelete,
  },
  hooks: {
    beforeValidate: [autoSlugHomelie],
    beforeChange: [validateParoisseContrib],
    afterChange: [
      ({ req, doc, operation }) => {
        if (operation === 'create') {
          const titre = typeof doc.titre === 'string' ? doc.titre : 'inconnu';
          const id = typeof doc.id === 'string' || typeof doc.id === 'number' ? String(doc.id) : 'inconnu';
          req.payload.logger.info(`[homelies] Nouvelle homélie créée : ${titre} (${id})`)
        }
      }
    ]
  },
  fields: [
    {
      name: 'titre',
      type: 'text',
      label: 'Titre',
      required: true,
      maxLength: 120,
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Slug (URL)',
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Généré automatiquement depuis la date et le titre.',
        position: 'sidebar',
      },
    },
    {
      name: 'pretre',
      type: 'text',
      label: 'Prêtre',
      required: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'paroisse',
      type: 'relationship',
      label: 'Paroisse',
      relationTo: 'paroisses',
      required: true,
      hasMany: false,
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'date',
      type: 'date',
      label: 'Date',
      required: true,
      index: true,
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly' },
      },
      defaultValue: () => new Date().toISOString(),
    },
    {
      name: 'audio',
      type: 'upload',
      relationTo: 'medias',
      label: 'Fichier Audio',
      required: true,
      filterOptions: {
        mimeType: { in: ['audio/mpeg', 'audio/mp4', 'audio/m4a', 'audio/aac'] },
      },
    },
    {
      name: 'transcript',
      type: 'richText',
      label: 'Transcription (optionnelle)',
      editor: lexicalEditor({}),
    },
  ],
}

export default Homelies
