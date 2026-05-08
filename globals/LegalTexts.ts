import type { GlobalConfig } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

import { isSuperAdmin } from '../lib/payload/access'

/**
 * LegalTexts — Global Payload (singleton).
 *
 * Mentions légales, CGU, politique de confidentialité + leurs versions.
 * Quand une version change, on positionne `requireReacceptance: true`
 * (consommé par story 9.7 côté front pour forcer l'utilisateur à
 * ré-accepter). Le contenu réel sera rédigé en story 9.7 — ici on pose
 * la mécanique avec des placeholders.
 */
export const LegalTexts: GlobalConfig = {
  slug: 'legal-texts',
  label: 'Textes légaux',
  access: {
    read: () => true,
    update: ({ req: { user } }) => isSuperAdmin(user),
  },
  admin: {
    description:
      'Mentions légales, CGU, confidentialité. Un changement de version déclenche la ré-acceptation utilisateur.',
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, req }) => {
        if (!originalDoc) return data as unknown
        const versionFields = [
          'mentionsLegalesVersion',
          'cguVersion',
          'confidentialiteVersion',
        ] as const
        const d = data as Record<string, unknown>
        const orig = originalDoc as Record<string, unknown>
        const changed = versionFields.some((f) => d[f] !== undefined && d[f] !== orig[f])
        if (changed) {
          req.payload.logger.info('[LegalTexts] Version changée — requireReacceptance: true')
          return { ...data, requireReacceptance: true } as unknown
        }
        return data as unknown
      },
    ],
    afterChange: [
      () => {
        try {
          revalidateTag('legal-texts')
          revalidatePath('/legal/[...slug]', 'page')
        } catch {
          /* no-op hors request Next */
        }
      },
    ],
  },
  fields: [
    {
      name: 'mentionsLegales',
      type: 'richText',
      label: 'Mentions légales',
    },
    {
      name: 'mentionsLegalesVersion',
      type: 'text',
      label: 'Version mentions légales',
      defaultValue: '2026-05-07',
    },
    {
      name: 'cgu',
      type: 'richText',
      label: "Conditions générales d'utilisation",
    },
    {
      name: 'cguVersion',
      type: 'text',
      label: 'Version CGU',
      defaultValue: '2026-05-07',
    },
    {
      name: 'confidentialite',
      type: 'richText',
      label: 'Politique de confidentialité',
    },
    {
      name: 'confidentialiteVersion',
      type: 'text',
      label: 'Version confidentialité',
      defaultValue: '2026-05-07',
    },
    {
      name: 'requireReacceptance',
      type: 'checkbox',
      label: 'Forcer ré-acceptation utilisateur',
      defaultValue: false,
      admin: {
        description:
          'Positionné automatiquement par hook beforeChange quand une version change. Consommé par story 9.7 (front).',
        readOnly: false,
      },
    },
  ],
}

export default LegalTexts
