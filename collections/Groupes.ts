import type { CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

import { groupeCreate, groupeDelete, groupeRead, groupeUpdate } from '../lib/payload/access-groupes'
import { groupeFeatures } from '../lib/payload/lexical-features'
import { autoSlugGroupe } from '../hooks/autoSlugGroupe'
import { validateParoisseContrib } from '../hooks/validateParoisseContrib'
import { searchIndexAfterChange, searchIndexAfterDelete } from '../hooks/search/index-after-change'
import {
  makeRevalidateAfterChange,
  makeRevalidateAfterDelete,
} from '../hooks/revalidateContentCache'
const PHONE_REGEX = /^\+?[\d\s\-\.]{8,15}$/

export const Groupes: CollectionConfig = {
  slug: 'groupes',
  labels: { singular: 'Groupe', plural: 'Groupes' },
  versions: {
    drafts: true,
    maxPerDoc: 10,
  },
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['nom', 'paroisse', 'categorieGroupe', 'statut', 'actif', 'updatedAt'],
    description: 'Groupes et mouvements paroissiaux.',
  },
  access: {
    read: groupeRead,
    create: groupeCreate,
    update: groupeUpdate,
    delete: groupeDelete,
  },
  hooks: {
    beforeValidate: [autoSlugGroupe],
    beforeChange: [validateParoisseContrib],
    afterChange: [
      searchIndexAfterChange,
      makeRevalidateAfterChange({
        kind: 'groupes',
        globalTags: ['sitemap:groupes'],
      }),
    ],
    afterDelete: [
      searchIndexAfterDelete,
      makeRevalidateAfterDelete({
        kind: 'groupes',
        globalTags: ['sitemap:groupes'],
      }),
    ],
  },
  fields: [
    {
      name: 'nom',
      type: 'text',
      label: 'Nom du groupe',
      required: true,
      maxLength: 100,
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Slug (URL)',
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Généré automatiquement depuis le nom.',
        position: 'sidebar',
      },
    },
    {
      name: 'description',
      type: 'richText',
      label: 'Description',
      editor: lexicalEditor({ features: groupeFeatures }),
    },
    {
      name: 'paroisse',
      type: 'relationship',
      label: 'Paroisse',
      relationTo: 'paroisses',
      required: true,
      hasMany: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'categorieGroupe',
      type: 'select',
      label: 'Catégorie',
      required: true,
      admin: { position: 'sidebar' },
      options: [
        { label: 'Chorale', value: 'chorale' },
        { label: 'Catéchèse', value: 'catechese' },
        { label: 'Scouts', value: 'scouts' },
        { label: 'EAP', value: 'eap' },
        { label: 'Équipes Notre-Dame', value: 'equipes-notre-dame' },
        { label: 'Saint-Vincent-de-Paul', value: 'saint-vincent' },
        { label: 'Jeunes', value: 'jeunes' },
        { label: 'Seniors', value: 'seniors' },
        { label: 'Service', value: 'service' },
        { label: 'Liturgie', value: 'liturgie' },
        { label: 'Autre', value: 'autre' },
      ],
    },
    {
      name: 'responsable',
      type: 'group',
      label: 'Responsable',
      fields: [
        {
          name: 'nom',
          type: 'text',
          label: 'Nom',
          required: true,
        },
        {
          name: 'email',
          type: 'email',
          label: 'Email',
        },
        {
          name: 'telephone',
          type: 'text',
          label: 'Téléphone',
          validate: (value: unknown) => {
            if (!value) return true
            if (typeof value !== 'string') return 'Le téléphone doit être une chaîne de caractères.'
            if (!PHONE_REGEX.test(value)) {
              return 'Format de téléphone invalide. Utilisez le format E.164 (ex: +33612345678).'
            }
            return true
          },
        },
      ],
    },
    {
      name: 'image',
      type: 'upload',
      label: 'Image de couverture',
      relationTo: 'medias',
      admin: { position: 'sidebar' },
    },
    {
      name: 'documents',
      type: 'array',
      label: 'Documents',
      maxRows: 10,
      admin: {
        description: 'Maximum 10 documents (PDF, images, etc.).',
      },
      fields: [
        {
          name: 'titre',
          type: 'text',
          label: 'Titre du document',
          required: true,
        },
        {
          name: 'fichier',
          type: 'upload',
          label: 'Fichier',
          relationTo: 'medias',
          required: true,
        },
      ],
    },
    {
      name: 'actif',
      type: 'checkbox',
      label: 'Actif',
      defaultValue: true,
      admin: {
        position: 'sidebar',
        description: "Les groupes inactifs n'apparaissent pas dans l'annuaire public.",
      },
    },
    {
      name: 'ordrePriorite',
      type: 'number',
      label: 'Ordre de priorité',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        description: "Ordre d'affichage dans l'annuaire (0 = premier).",
      },
    },
    {
      name: 'statut',
      type: 'select',
      label: 'Statut',
      required: true,
      defaultValue: 'draft',
      admin: { position: 'sidebar' },
      options: [
        { label: 'Brouillon', value: 'draft' },
        { label: 'Publié', value: 'published' },
      ],
    },
  ],
}

export default Groupes
