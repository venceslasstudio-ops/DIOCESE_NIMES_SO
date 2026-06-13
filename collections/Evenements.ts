/* eslint-disable @typescript-eslint/no-unnecessary-condition */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-confusing-void-expression */
/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unsafe-call */

import type { CollectionConfig } from 'payload'
import {
  BoldFeature,
  ItalicFeature,
  LinkFeature,
  lexicalEditor,
  OrderedListFeature,
  UnorderedListFeature,
} from '@payloadcms/richtext-lexical'
import { autoSlugEvenement } from '../hooks/autoSlugEvenement'
import { validateParoisseContrib } from '../hooks/validateParoisseContrib'
import { validateRruleString } from '../lib/payload/validate-rrule'
import { wpSyncedField } from '../lib/wp-sync/wp-synced-field'
import { wpSyncAfterChange, wpSyncAfterDelete } from '../hooks/wp-sync/after-change-document'
import { feuilleHookEvenements } from '../hooks/feuille/evenements-after-change'
import { searchIndexAfterChange, searchIndexAfterDelete } from '../hooks/search/index-after-change'
import {
  makeRevalidateAfterChange,
  makeRevalidateAfterDelete,
} from '../hooks/revalidateContentCache'
import { logger } from '../lib/logger'
import type { Evenement } from '../payload-types'

import { isContributeur } from '../lib/payload/access'
import { assignCreatedBy } from '../hooks/assignCreatedBy'

export const Evenements: CollectionConfig = {
  slug: 'evenements',
  admin: { useAsTitle: 'titre', defaultColumns: ['titre', 'dateDebut', 'categorie', 'statut'] },
  versions: { drafts: true },
  access: {
    read: () => true,
    create: ({ req: { user } }) => {
      if (!user) return false
      const role = (user as unknown as { role?: string })?.role
      return ['super-admin', 'pretre', 'contributeur'].includes(role ?? '')
    },
    update: ({ req }) => {
      const user = req.user
      if (!user) return false
      const role = (user as unknown as { role?: string })?.role
      if (['super-admin', 'pretre'].includes(role ?? '')) return true
      if (isContributeur(user)) {
        // En access control on vérifie que le user ne voit/modifie que ce qu'il a le droit.
        // L'update constraint est généralement `where` { paroisses: { in: myParoisses } }
        // Mais ici return true/false au global. On retourne une contrainte query.
        const contribIds =
          (user as any).paroissesContrib?.map((p: any) => (typeof p === 'object' ? p.id : p)) ?? []
        return {
          paroisses: {
            in: contribIds,
          },
        }
      }
      return false
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      const role = (user as unknown as { role?: string })?.role
      return ['super-admin', 'pretre'].includes(role ?? '')
    },
  },
  hooks: {
    beforeValidate: [autoSlugEvenement],
    beforeChange: [validateParoisseContrib, assignCreatedBy],
    afterChange: [
      wpSyncAfterChange,
      feuilleHookEvenements,
      searchIndexAfterChange,
      ({ doc, operation }) => {
        const typedDoc = doc as unknown as Evenement
        if (typedDoc.statut === 'published' && operation === 'update') {
          void Promise.resolve()
            .then(async () => {
              if (typedDoc.paroisses && Array.isArray(typedDoc.paroisses)) {
                const paroissesIds = typedDoc.paroisses.map((p) =>
                  typeof p === 'object' && p !== null && 'id' in p ? p.id : p,
                ) as number[]
                const { enqueueNotification } =
                  await import('../lib/notifications/notification-queue')
                await enqueueNotification({
                  type: 'événement',
                  targetParoisses: paroissesIds.map(String),
                  title: `Nouvel événement : ${typedDoc.titre}`,
                  body: typedDoc.lieu ? `Lieu: ${typedDoc.lieu}` : '',
                  url: `/agenda/${typedDoc.slug}`,
                })
              }
            })
            .catch((err: unknown) =>
              logger.error({ err, docId: typedDoc.id }, 'afterChange evenement failed'),
            )
        }
      },
      makeRevalidateAfterChange({
        kind: 'evenements',
        globalTags: ['sitemap:evenements'],
        paroisseScopedPrefixes: ['evenements:upcoming', 'evenements:paroisse'],
      }),
    ],
    afterDelete: [
      wpSyncAfterDelete,
      searchIndexAfterDelete,
      makeRevalidateAfterDelete({
        kind: 'evenements',
        globalTags: ['sitemap:evenements'],
        paroisseScopedPrefixes: ['evenements:upcoming', 'evenements:paroisse'],
      }),
    ],
  },
  fields: [
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'utilisateurs',
      label: 'Créé par',
      index: true,
      admin: { position: 'sidebar', readOnly: true },
    },
    { name: 'titre', type: 'text', required: true, maxLength: 120 },
    { name: 'slug', type: 'text', unique: true, admin: { readOnly: true, position: 'sidebar' } },
    {
      name: 'description',
      type: 'richText',
      editor: lexicalEditor({
        features: [
          BoldFeature(),
          ItalicFeature(),
          LinkFeature(),
          UnorderedListFeature(),
          OrderedListFeature(),
        ],
      }),
    },
    {
      name: 'dateDebut',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    { name: 'dateFin', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
    {
      name: 'rrule',
      type: 'text',
      validate: (val: string | null | undefined) => {
        if (!val) return true
        if (!validateRruleString(val)) return 'Règle de récurrence invalide'
        return true
      },
      admin: {
        description:
          'Règle de récurrence RFC 5545 (sans préfixe RRULE:). Ex: FREQ=WEEKLY;BYDAY=MO,WE,FR — Laisser vide pour un événement ponctuel.',
        placeholder: 'FREQ=MONTHLY;BYDAY=1FR',
      },
    },
    {
      name: 'paroisses',
      type: 'relationship',
      relationTo: 'paroisses',
      hasMany: true,
      required: true,
    },
    { name: 'lieu', type: 'text', maxLength: 200 },
    {
      name: 'lieuGps',
      type: 'group',
      fields: [
        { name: 'lat', type: 'number' },
        { name: 'lng', type: 'number' },
      ],
    },
    { name: 'places', type: 'number', min: 1 },
    { name: 'inscriptionActive', type: 'checkbox', defaultValue: false },
    {
      name: 'categorie',
      type: 'select',
      required: true,
      options: [
        { label: 'Messe', value: 'messe' },
        { label: 'Messe spéciale', value: 'messe-speciale' },
        { label: 'Annulation messe', value: 'annulation-messe' },
        { label: 'Catéchèse', value: 'catechese' },
        { label: 'Réunion', value: 'reunion' },
        { label: 'Kermesse', value: 'kermesse' },
        { label: 'Pèlerinage', value: 'pelerinage' },
        { label: 'Concert', value: 'concert' },
        { label: 'Formation', value: 'formation' },
        { label: 'Adoration', value: 'adoration' },
        { label: 'Autre', value: 'autre' },
      ],
    },
    {
      name: 'categorieSpeciale',
      type: 'select',
      options: [
        { label: '1er Vendredi NDE', value: 'premier-vendredi-nde' },
        { label: 'Messe Chrismale', value: 'messe-chrismale' },
        { label: 'Retraite Diocésaine', value: 'retraite-diocesaine' },
        { label: 'Procession Corpus Christi', value: 'procession-corpus-christi' },
        { label: 'Semaine Sainte', value: 'semaine-sainte' },
      ],
    },
    {
      name: 'image',
      type: 'relationship',
      relationTo: 'medias',
      filterOptions: {
        mimeType: { in: ['image/jpeg', 'image/png', 'image/webp'] },
      },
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
    {
      name: 'statut',
      type: 'select',
      options: [
        { label: 'Brouillon', value: 'draft' },
        { label: 'En révision', value: 'review' },
        { label: 'Programmé', value: 'scheduled' },
        { label: 'Publié', value: 'published' },
        { label: 'Annulé', value: 'annule' },
      ],
      defaultValue: 'draft',
      access: {
        // Un contributeur ne pose que `draft` ou `review` (soumission en
        // relecture, K2) — publication/programmation réservées aux rôles
        // qui publient. Champ refusé → Payload l'ignore (statut inchangé).
        create: ({ req: { user }, data }) => {
          if ((user as unknown as { role?: string })?.role !== 'contributeur') return true
          const next = (data as { statut?: string } | undefined)?.statut
          return next === undefined || next === 'draft' || next === 'review'
        },
        update: ({ req: { user }, data }) => {
          if ((user as unknown as { role?: string })?.role !== 'contributeur') return true
          const next = (data as { statut?: string } | undefined)?.statut
          return next === undefined || next === 'draft' || next === 'review'
        },
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'datePublicationProgrammee',
      type: 'date',
      label: 'Date de publication programmée',
      access: {
        update: ({ req: { user } }) =>
          (user as unknown as { role?: string })?.role !== 'contributeur',
      },
      admin: {
        position: 'sidebar',
        condition: (data) => (data as { statut?: string }).statut === 'scheduled',
        date: { pickerAppearance: 'dayAndTime' },
        description:
          'À cette date, le cron publish-scheduled passera l’événement en « Publié » automatiquement.',
      },
    },
  ],
}
