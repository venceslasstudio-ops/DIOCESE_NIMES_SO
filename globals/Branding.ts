import type { GlobalConfig } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

import { isSuperAdmin } from '../lib/payload/access'

/**
 * Branding — Global Payload (singleton).
 *
 * Identité visuelle : logos, icône PWA source, image OG par défaut,
 * surcharges de couleurs (sinon design.md fait foi), nom de l'app.
 *
 * Story 1.5 — Les champs média sont en `text` (URL/path) en attendant
 * la création de la collection `medias` en story 1.8 ; ils seront convertis
 * en `relationship → medias` à ce moment-là (cf. deferred-work.md).
 */
export const Branding: GlobalConfig = {
  slug: 'branding',
  label: 'Identité visuelle',
  access: {
    read: () => true,
    update: ({ req: { user } }) => isSuperAdmin(user),
  },
  admin: {
    description:
      "Logos, icônes, image Open Graph par défaut, surcharges couleurs et nom d'app.",
  },
  hooks: {
    afterChange: [
      () => {
        try {
          revalidateTag('branding')
          revalidatePath('/', 'layout')
        } catch {
          /* no-op hors request Next */
        }
      },
    ],
  },
  fields: [
    {
      name: 'logoMainUrl',
      type: 'text',
      label: 'Logo principal (URL ou path)',
      admin: {
        description:
          "Logo carré transparent. Sera converti en relation → medias en story 1.8.",
      },
    },
    {
      name: 'logoFooterUrl',
      type: 'text',
      label: 'Logo footer (URL ou path)',
      admin: {
        description: "Variante footer (peut être identique au principal).",
      },
    },
    {
      name: 'appIconSvgUrl',
      type: 'text',
      label: "Icône PWA SVG source (URL ou path)",
      admin: {
        description: 'SVG source pour la génération des icônes PWA (story 1.12).',
      },
    },
    {
      name: 'ogDefaultImageUrl',
      type: 'text',
      label: 'Image Open Graph par défaut (1200×630, URL ou path)',
    },
    {
      name: 'colorPrimaryOverride',
      type: 'text',
      label: 'Surcharge couleur primaire (hex)',
      admin: {
        description:
          "Optionnel. Si vide, utilise design.md (#7A9E7E). Format attendu : #RRGGBB.",
      },
    },
    {
      name: 'colorAccentOverride',
      type: 'text',
      label: 'Surcharge couleur accent (hex)',
    },
    {
      name: 'appName',
      type: 'text',
      label: "Nom de l'application",
      defaultValue: 'Paroisse Nîmes Sud-Ouest',
    },
    {
      name: 'appShortName',
      type: 'text',
      label: 'Nom court (PWA)',
      defaultValue: 'Nîmes Sud-Ouest Catho',
    },
    {
      name: 'metaDescription',
      type: 'text',
      label: 'Meta description par défaut (≤ 160 chars)',
      maxLength: 160,
      defaultValue:
        'Paroisse Nîmes Sud-Ouest — communauté des 5 paroisses catholiques.',
    },
  ],
}

export default Branding
