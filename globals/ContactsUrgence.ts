import type { GlobalConfig } from 'payload'
import { revalidateTag } from 'next/cache'

import { isPretre, isSuperAdmin } from '../lib/payload/access'

const PHONE_FR_REGEX = /^(?:\+33|0)[1-9](?:[ .\-]?\d{2}){4}$/

export const ContactsUrgence: GlobalConfig = {
  slug: 'contacts-urgence',
  label: "Contacts d'urgence",
  access: {
    read: () => true,
    update: ({ req: { user } }) => Boolean(user && (isSuperAdmin(user) || isPretre(user))),
  },
  admin: {
    description: "Numéros et emails d'urgence affichés publiquement (veille obsèques, etc.).",
  },
  hooks: {
    afterChange: [
      () => {
        try {
          revalidateTag('contacts-urgence')
        } catch {
          /* no-op hors request Next */
        }
      },
    ],
  },
  fields: [
    {
      name: 'veilleObseques',
      label: 'Numéro veille obsèques (24/7)',
      type: 'text',
      required: true,
      validate: (val: unknown) => {
        if (typeof val !== 'string') return 'Téléphone requis'
        return PHONE_FR_REGEX.test(val) || 'Format invalide (ex: 06 08 93 81 07)'
      },
      defaultValue: '+33608938107',
    },
    {
      name: 'email',
      label: 'Email de contact urgence',
      type: 'email',
      required: true,
      defaultValue: 'contact@nimes-sud.catholique.fr',
    },
    {
      name: 'notes',
      label: 'Notes internes (ops)',
      type: 'textarea',
    },
  ],
}

export default ContactsUrgence
