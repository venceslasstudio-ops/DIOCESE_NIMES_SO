import type { CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

import { homelieCreate, homelieRead, homelieUpdateDelete } from '../lib/payload/access-homelies'
import { validateParoisseContrib } from '../hooks/validateParoisseContrib'
import { queueHomelieAudio } from '../hooks/queueHomelieAudio'
import { autoSlugHomelie } from '../hooks/autoSlugHomelie'
import { notifyHomeliePublished } from '../hooks/notifyHomeliePublished'
import { transcribeHomelie } from '../hooks/transcribeHomelie'
import { wpSyncedField } from '../lib/wp-sync/wp-synced-field'
import { wpSyncAfterChange, wpSyncAfterDelete } from '../hooks/wp-sync/after-change-document'
import { searchIndexAfterChange, searchIndexAfterDelete } from '../hooks/search/index-after-change'
import {
  makeRevalidateAfterChange,
  makeRevalidateAfterDelete,
} from '../hooks/revalidateContentCache'

export const Homelies: CollectionConfig = {
  slug: 'homelies',
  labels: { singular: 'Homélie', plural: 'Homélies' },
  typescript: {
    interface: 'Homelie',
  },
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
    beforeChange: [validateParoisseContrib, queueHomelieAudio],
    afterChange: [
      wpSyncAfterChange,
      notifyHomeliePublished,
      transcribeHomelie,
      searchIndexAfterChange,
      makeRevalidateAfterChange({
        kind: 'homelies',
        globalTags: ['sitemap:homelies'],
        paroisseScopedPrefixes: ['homelies:recent'],
      }),
      ({ req, doc, operation }) => {
        if (operation === 'create') {
          const typedDoc = doc as Record<string, unknown>
          const titre = typeof typedDoc.titre === 'string' ? typedDoc.titre : 'inconnu'
          const id =
            typeof typedDoc.id === 'string' || typeof typedDoc.id === 'number'
              ? String(typedDoc.id)
              : 'inconnu'
          req.payload.logger.info(`[homelies] Nouvelle homélie créée : ${titre} (${id})`)
        }
      },
    ],
    afterDelete: [
      wpSyncAfterDelete,
      searchIndexAfterDelete,
      makeRevalidateAfterDelete({
        kind: 'homelies',
        globalTags: ['sitemap:homelies'],
        paroisseScopedPrefixes: ['homelies:recent'],
      }),
    ],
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
      name: 'transcript',
      type: 'richText',
      label: 'Texte de l’homélie',
      editor: lexicalEditor({}),
      admin: {
        description:
          'Le texte est la source de l’homélie : l’audio est généré automatiquement par synthèse vocale après la publication. Si vous déposez plutôt un audio, le texte peut être transcrit automatiquement (Groq Whisper).',
      },
    },
    {
      name: 'audio',
      type: 'upload',
      relationTo: 'medias',
      label: 'Fichier audio (généré ou déposé)',
      required: false,
      filterOptions: {
        mimeType: { in: ['audio/mpeg', 'audio/mp4', 'audio/m4a', 'audio/aac'] },
      },
      admin: {
        description:
          'Laissez vide : l’audio est créé automatiquement depuis le texte (voix prédéfinie). Un fichier déposé ici remplace la génération.',
      },
    },
    {
      name: 'audioStatus',
      type: 'select',
      label: 'Synthèse vocale',
      options: [
        { label: 'En attente de génération', value: 'pending' },
        { label: 'Génération en cours', value: 'processing' },
        { label: 'Audio prêt', value: 'done' },
        { label: 'Erreur de génération', value: 'error' },
      ],
      index: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Géré automatiquement par le moteur TTS (cron toutes les 10 min).',
      },
    },
    {
      name: 'ttsError',
      type: 'text',
      label: 'Dernière erreur TTS',
      admin: { position: 'sidebar', readOnly: true, condition: (data) => Boolean(data.ttsError) },
    },
    {
      name: 'audioGenere',
      type: 'checkbox',
      label: 'Audio issu de la synthèse vocale',
      defaultValue: false,
      admin: { hidden: true },
    },
    wpSyncedField,
    {
      name: 'wpSyncActions',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: {
          Field: '@/components/admin/wp-sync-sidebar-field',
        },
      },
    },
  ],
}

export default Homelies
