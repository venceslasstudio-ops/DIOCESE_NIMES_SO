import type { GlobalConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

import { canPublish } from '../lib/payload/access'
import { validateLegalVersionBump } from '../hooks/validate-legal-version'
import { pushHistorique } from '../hooks/push-historique'
import { maybeFlagMajorBump } from '../hooks/maybe-flag-major-bump'
import { revalidateLegalPaths } from '../hooks/revalidate-legal-paths'

export const Confidentialite: GlobalConfig = {
  slug: 'confidentialite',
  label: 'Politique de confidentialité',
  access: {
    read: () => true,
    update: ({ req: { user } }) => canPublish(user),
  },
  admin: {
    description:
      'Politique de confidentialité RGPD. Toute modification exige un bump de version semver. Un bump major force la ré-acceptation utilisateur.',
  },
  hooks: {
    beforeChange: [validateLegalVersionBump('confidentialite'), pushHistorique('confidentialite')],
    afterChange: [maybeFlagMajorBump('confidentialite'), revalidateLegalPaths('confidentialite')],
  },
  fields: [
    {
      name: 'version',
      type: 'text',
      required: true,
      label: 'Version (semver)',
      validate: (val: unknown) =>
        typeof val === 'string' && /^\d+\.\d+\.\d+$/.test(val) ? true : 'Format X.Y.Z requis',
    },
    {
      name: 'entreeEnVigueur',
      type: 'date',
      required: true,
      label: "Date d'entrée en vigueur",
    },
    {
      name: 'contenu',
      type: 'richText',
      editor: lexicalEditor({}),
      required: true,
      label: 'Contenu',
    },
    {
      name: 'notesDeVersion',
      type: 'textarea',
      label: 'Notes de version',
      admin: {
        description: 'Résumé des changements (affiché dans les emails de notification).',
      },
    },
    {
      name: 'dernierePublicationParId',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      label: 'Publié par',
      admin: { readOnly: true },
    },
    {
      name: 'historique',
      type: 'array',
      label: 'Historique des versions',
      admin: { readOnly: true },
      fields: [
        { name: 'version', type: 'text', required: true, label: 'Version' },
        {
          name: 'entreeEnVigueur',
          type: 'date',
          required: true,
          label: "Date d'entrée en vigueur",
        },
        { name: 'contenu', type: 'richText', editor: lexicalEditor({}), label: 'Contenu' },
        {
          name: 'publieParId',
          type: 'relationship',
          relationTo: 'utilisateurs',
          label: 'Publié par',
        },
        { name: 'publieAt', type: 'date', required: true, label: 'Date de publication' },
      ],
    },
  ],
}

export default Confidentialite
