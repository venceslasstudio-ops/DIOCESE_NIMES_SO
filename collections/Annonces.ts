import type { CollectionBeforeOperationHook, CollectionConfig, FieldAccess } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

import {
  annonceCreate,
  annonceDelete,
  annonceRead,
  annonceUpdate,
} from '../lib/payload/access-annonces'
import { validateLexicalJson } from '../lib/payload/validate-lexical'
import { annonceFeatures } from '../lib/payload/lexical-features'
import { assignAuteur } from '../hooks/assignAuteur'
import { autoExtrait } from '../hooks/autoExtrait'
import { autoSlug } from '../hooks/autoSlug'
import { filterDateExpiration } from '../hooks/filterDateExpiration'
import { notifyModerationWorkflow } from '../hooks/notifyModerationWorkflow'
import { sanitizeTitre } from '../hooks/sanitizeTitre'
import { validateParoisseContrib } from '../hooks/validateParoisseContrib'
import { validateStatutTransition } from '../hooks/validateStatutTransition'
import { checkBadwordsAnnonce } from '../hooks/checkBadwordsAnnonce'
import { wpSyncedField } from '../lib/wp-sync/wp-synced-field'
import { wpSyncAfterChange, wpSyncAfterDelete } from '../hooks/wp-sync/after-change-document'
import { feuilleHookAnnonces } from '../hooks/feuille/annonces-after-change'
import { searchIndexAfterChange, searchIndexAfterDelete } from '../hooks/search/index-after-change'
import {
  makeRevalidateAfterChange,
  makeRevalidateAfterDelete,
} from '../hooks/revalidateContentCache'
import { isSuperAdmin, isModerateur, isPretre } from '../lib/payload/access'

const URL_REGEX = /^https:\/\/[^\s<>"']+$/

const canReadModerationField: FieldAccess = ({ req: { user } }) => {
  const u = user as Parameters<typeof isSuperAdmin>[0]
  return isSuperAdmin(u) || isModerateur(u) || isPretre(u)
}

export const Annonces: CollectionConfig = {
  slug: 'annonces',
  labels: { singular: 'Annonce', plural: 'Annonces' },
  versions: {
    drafts: true,
    maxPerDoc: 10,
  },
  admin: {
    useAsTitle: 'titre',
    defaultColumns: ['titre', 'paroisse', 'categorie', 'statut', 'updatedAt'],
    description: 'Annonces paroissiales — workflow draft → review → published.',
  },
  access: {
    read: annonceRead,
    create: annonceCreate,
    update: annonceUpdate,
    delete: annonceDelete,
  },
  hooks: {
    beforeValidate: [sanitizeTitre, autoSlug],
    beforeChange: [
      assignAuteur,
      validateParoisseContrib,
      validateStatutTransition,
      autoExtrait,
      checkBadwordsAnnonce,
    ],
    // Cast justifié : le type de retour de BeforeOperationHook est un générique
    // complexe (Parameters<OperationMap>) que TypeScript ne peut pas réconcilier
    // avec notre signature plus simple. La structure est correcte à l'exécution.
    beforeOperation: [filterDateExpiration as unknown as CollectionBeforeOperationHook],
    afterChange: [
      wpSyncAfterChange,
      feuilleHookAnnonces,
      notifyModerationWorkflow,
      searchIndexAfterChange,
      makeRevalidateAfterChange({
        kind: 'annonces',
        globalTags: ['sitemap:annonces'],
        paroisseScopedPrefixes: ['annonces:published', 'annonces:paroisse'],
      }),
    ],
    afterDelete: [
      wpSyncAfterDelete,
      searchIndexAfterDelete,
      makeRevalidateAfterDelete({
        kind: 'annonces',
        globalTags: ['sitemap:annonces'],
        paroisseScopedPrefixes: ['annonces:published', 'annonces:paroisse'],
      }),
    ],
  },
  fields: [
    // ── Colonne principale ──────────────────────────────────────────────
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
        description: 'Généré automatiquement depuis le titre.',
        position: 'sidebar',
      },
    },
    {
      name: 'contenu',
      type: 'richText',
      label: 'Contenu',
      required: true,
      editor: lexicalEditor({ features: annonceFeatures }),
      validate: (value: unknown) => {
        try {
          validateLexicalJson(value)
        } catch (err) {
          return err instanceof Error ? err.message : 'Contenu Lexical invalide.'
        }
        return true
      },
    },
    {
      name: 'extrait',
      type: 'textarea',
      label: 'Extrait (auto-généré)',
      maxLength: 300,
      admin: {
        readOnly: true,
        description: 'Calculé automatiquement depuis le contenu. Non modifiable.',
      },
    },
    // ── Sidebar ────────────────────────────────────────────────────────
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
      name: 'categorie',
      type: 'select',
      label: 'Catégorie',
      required: true,
      admin: { position: 'sidebar' },
      options: [
        { label: 'Annonce', value: 'annonce' },
        { label: 'Événement', value: 'evenement' },
        { label: "Besoin d'aide", value: 'besoin' },
        { label: 'Offre de service', value: 'offre' },
        { label: 'Urgence', value: 'urgence' },
      ],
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
        { label: 'En révision', value: 'review' },
        { label: 'Programmé', value: 'scheduled' },
        { label: 'Publié', value: 'published' },
        { label: 'Archivé', value: 'archived' },
      ],
    },
    {
      name: 'datePublicationProgrammee',
      type: 'date',
      label: 'Date de publication programmée',
      admin: {
        position: 'sidebar',
        condition: (data) => (data as { statut?: string }).statut === 'scheduled',
        date: { pickerAppearance: 'dayAndTime' },
        description:
          'À cette date, le cron publish-scheduled passera l’annonce en « Publié » automatiquement.',
      },
    },
    {
      name: 'commentaireModeration',
      type: 'textarea',
      label: 'Commentaire de modération',
      maxLength: 1000,
      access: {
        read: canReadModerationField,
        update: canReadModerationField,
        create: canReadModerationField,
      },
      admin: {
        position: 'sidebar',
        description: 'Raison du refus (visible uniquement par modérateurs/prêtres/admins).',
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      label: 'Date de première publication',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Auto-assigné à la première publication. Immuable ensuite.',
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'photo',
      type: 'upload',
      label: 'Photo',
      relationTo: 'medias',
      admin: { position: 'sidebar' },
    },
    {
      name: 'lienExterne',
      type: 'text',
      label: 'Lien externe (https://…)',
      admin: { position: 'sidebar' },
      validate: (value: unknown) => {
        if (!value) return true
        if (typeof value !== 'string') return 'Le lien externe doit être une chaîne de caractères.'
        if (!URL_REGEX.test(value)) {
          return "URL invalide. Doit commencer par https:// et ne pas contenir d'espaces ni de caractères spéciaux."
        }
        // Refuse des schémas dangereux s'ils étaient encodés autrement
        const lower = value.toLowerCase()
        if (
          lower.startsWith('javascript:') ||
          lower.startsWith('data:') ||
          lower.startsWith('vbscript:') ||
          lower.startsWith('file:')
        ) {
          return "Ce type d'URL est interdit."
        }
        return true
      },
    },
    {
      name: 'dateExpiration',
      type: 'date',
      label: "Date d'expiration",
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: "Passée cette date, l'annonce disparaît du feed public.",
      },
    },
    {
      name: 'auteur',
      type: 'relationship',
      label: 'Auteur',
      relationTo: 'utilisateurs',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Assigné automatiquement au créateur.',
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
  ],
}

export default Annonces
