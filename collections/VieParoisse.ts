import type { CollectionConfig, Where } from 'payload'
import {
  lexicalEditor,
  BoldFeature,
  ItalicFeature,
  ParagraphFeature,
} from '@payloadcms/richtext-lexical'

import {
  isSuperAdmin,
  isPretre,
  isContributeur,
  isModerateur,
  canPublish,
  paroissesContribSlugs,
} from '../lib/payload/access'
import { notifyVieParoissePublished } from '../hooks/notifyVieParoissePublished'
import { validateParoisseContrib } from '../hooks/validateParoisseContrib'
import { assignCreatedBy } from '../hooks/assignCreatedBy'
import { generateSlugVieParoisse, validateVieParoisse } from '../hooks/validateVieParoisse'
import { feuilleHookVieParoisse } from '../hooks/feuille/vie-paroisse-after-change'

type UserArg = Parameters<typeof isSuperAdmin>[0]

const isAdminUser = (u: UserArg): boolean => isSuperAdmin(u) || isPretre(u) || isModerateur(u)

/**
 * Collection VieParoisse — décès, mariages, baptêmes.
 *
 * Chaque événement est lié à une paroisse et géré avec le workflow
 * draft → review → published (un contributeur soumet en relecture,
 * un prêtre/super-admin publie). Consentement photo et publication
 * RGPD gérés explicitement.
 *
 * Slug : vie-paroisse (conforme CLAUDE.md kebab-case)
 */
export const VieParoisse: CollectionConfig = {
  slug: 'vie-paroisse',
  labels: { singular: 'Événement de vie', plural: 'Vie de la paroisse' },
  defaultSort: '-dateEvenement',
  admin: {
    useAsTitle: 'nomPrincipal',
    defaultColumns: ['type', 'nomPrincipal', 'dateEvenement', 'paroisse', 'statut'],
    description: 'Décès, mariages et baptêmes des paroissiens.',
  },
  access: {
    create: ({ req: { user } }) => {
      const u = user as UserArg
      if (isSuperAdmin(u) || isPretre(u)) return true
      if (isContributeur(u)) {
        const slugs = paroissesContribSlugs(u)
        return slugs.length > 0
      }
      return false
    },
    read: ({ req: { user } }) => {
      const u = user as UserArg
      // Admin : tout voir
      if (isAdminUser(u)) return true
      // Authentifié staff
      if (isContributeur(u)) {
        const slugs = paroissesContribSlugs(u)
        if (slugs.length === 0) return false
        // Voit ses propres brouillons + tout le publié avec consentement
        const where: Where = {
          or: [
            {
              and: [
                { statut: { equals: 'published' } },
                { consentementPublication: { equals: true } },
              ],
            },
            { 'paroisse.slug': { in: slugs } },
          ],
        }
        return where
      }
      // Public : uniquement publié + consentement publication
      const where: Where = {
        and: [{ statut: { equals: 'published' } }, { consentementPublication: { equals: true } }],
      }
      return where
    },
    update: ({ req: { user } }) => {
      const u = user as UserArg
      if (canPublish(u)) return true
      if (!isContributeur(u)) return false
      const slugs = paroissesContribSlugs(u)
      if (slugs.length === 0) return false
      // Contributeur : modifie les documents de sa paroisse créés dans les
      // 24h — brouillons, soumissions en relecture (retouche avant validation)
      // et publiés (l'édition repasse en review via le composer, K2).
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      const where: Where = {
        and: [
          { 'paroisse.slug': { in: slugs } },
          { statut: { in: ['draft', 'review', 'published'] } },
          { createdAt: { greater_than: since } },
        ],
      }
      return where
    },
    delete: ({ req: { user } }) => canPublish(user),
  },
  hooks: {
    beforeValidate: [generateSlugVieParoisse],
    beforeChange: [validateParoisseContrib, validateVieParoisse, assignCreatedBy],
    afterChange: [feuilleHookVieParoisse, notifyVieParoissePublished],
    afterRead: [
      ({ doc, req }) => {
        interface DocShape {
          consentementPhoto?: boolean
          photo?: unknown
        }
        const u = req.user as UserArg
        const d = doc as DocShape
        // Masquer la photo si pas de consentement et utilisateur non-admin
        if (!isAdminUser(u) && !d.consentementPhoto) {
          d.photo = null
        }
        return d
      },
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
    // ─── Sidebar : type, statut, slug ──────────────────────────
    {
      name: 'type',
      type: 'select',
      label: "Type d'événement",
      required: true,
      options: [
        { label: 'Décès', value: 'deces' },
        { label: 'Mariage', value: 'mariage' },
        { label: 'Baptême', value: 'bapteme' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'statut',
      type: 'select',
      label: 'Statut',
      options: [
        { label: 'Brouillon', value: 'draft' },
        { label: 'En révision', value: 'review' },
        { label: 'Publié', value: 'published' },
      ],
      defaultValue: 'draft',
      required: true,
      access: {
        // Seul pretre/super-admin peut passer en published ; un contributeur
        // ne pose que draft/review (soumission en relecture, K2). Le hook
        // validateVieParoisse clampe de toute façon `published` pour les
        // rôles qui ne publient pas.
        update: ({ req: { user }, data }) => {
          if (canPublish(user)) return true
          if (!isContributeur(user)) return false
          const next = (data as { statut?: string } | undefined)?.statut
          return next === undefined || next === 'draft' || next === 'review'
        },
      },
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Slug',
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Auto-généré : <type>-<nom>-<année>',
        position: 'sidebar',
      },
    },
    // ─── Groupe Événement ─────────────────────────────────────
    {
      type: 'collapsible',
      label: 'Événement',
      fields: [
        {
          name: 'nomPrincipal',
          type: 'text',
          label: 'Nom principal',
          required: true,
          maxLength: 100,
          admin: {
            description: 'Défunt·e, marié·e principal·e ou baptisé·e',
          },
        },
        {
          name: 'nomSecondaire',
          type: 'text',
          label: 'Second·e marié·e',
          maxLength: 100,
          admin: {
            description: 'Nom du/de la second·e marié·e',
            condition: (data) => (data as { type?: string }).type === 'mariage',
          },
        },
        {
          name: 'dateEvenement',
          type: 'date',
          label: "Date de l'événement",
          required: true,
          admin: {
            date: {
              pickerAppearance: 'dayOnly',
              displayFormat: 'dd/MM/yyyy',
            },
          },
        },
        {
          name: 'paroisse',
          type: 'relationship',
          label: 'Paroisse',
          relationTo: 'paroisses',
          required: true,
        },
        {
          name: 'pretre',
          type: 'relationship',
          label: 'Prêtre célébrant',
          relationTo: 'utilisateurs',
          filterOptions: {
            role: { equals: 'pretre' },
          },
        },
      ],
    },
    // ─── Groupe Contenu ─────────────────────────────────────
    {
      type: 'collapsible',
      label: 'Contenu',
      fields: [
        {
          name: 'description',
          type: 'richText',
          label: 'Description',
          editor: lexicalEditor({
            features: [ParagraphFeature(), BoldFeature(), ItalicFeature()],
          }),
          admin: {
            description: 'Texte court (300 caractères max recommandé)',
          },
        },
        {
          name: 'photo',
          type: 'upload',
          label: 'Photo',
          relationTo: 'medias',
        },
      ],
    },
    // ─── Groupe Confidentialité ──────────────────────────────
    {
      type: 'collapsible',
      label: '⚠️ Confidentialité RGPD',
      fields: [
        {
          name: 'consentementPhoto',
          type: 'checkbox',
          label: 'Accord famille pour afficher la photo',
          defaultValue: false,
          admin: {
            description:
              '⚠️ RGPD — Sans cet accord, la photo ne sera jamais visible publiquement même si elle est uploadée.',
          },
        },
        {
          name: 'consentementPublication',
          type: 'checkbox',
          label: 'Accord pour publication publique',
          defaultValue: true,
          admin: {
            description:
              '⚠️ RGPD — Si décoché, seul le prénom et l\'initiale du nom seront affichés (ex. "Marie D.").',
          },
        },
      ],
    },
    // ─── Champ interne (avertissements) ─────────────────────
    {
      name: 'commentairesInternes',
      type: 'textarea',
      label: 'Avertissements internes',
      admin: {
        readOnly: true,
        description: 'Générés automatiquement par les validations du système.',
        condition: (_data, _siblingData, { user }) => {
          const u = user as UserArg
          return isAdminUser(u)
        },
      },
      access: {
        update: () => false, // jamais modifiable manuellement
      },
    },
  ],
}
