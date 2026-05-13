import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import sanitizeHtml from 'sanitize-html'

import { checkBadwordsIntention } from '../hooks/checkBadwordsIntention'
import { notifyIntentionWorkflow } from '../hooks/notifyIntentionWorkflow'
import { feuilleHookIntentions } from '../hooks/feuille/intentions-priere-after-change'
import {
  intentionCreate,
  intentionDelete,
  intentionRead,
  intentionUpdate,
} from '../lib/payload/access-intentions'

const sanitizeTexte: CollectionBeforeChangeHook = ({ data }) => {
  if (data.texte && typeof data.texte === 'string') {
    data.texte = sanitizeHtml(data.texte, {
      allowedTags: [], // Pas de HTML du tout
      allowedAttributes: {},
    })
  }
  if (data.prenom && typeof data.prenom === 'string') {
    data.prenom = sanitizeHtml(data.prenom, {
      allowedTags: [],
      allowedAttributes: {},
    })
  }
  return data
}

export const IntentionsPriere: CollectionConfig = {
  slug: 'intentions-priere',
  labels: {
    singular: 'Intention de prière',
    plural: 'Intentions de prière',
  },
  admin: {
    useAsTitle: 'texte',
    defaultColumns: ['texte', 'statut', 'anonyme', 'prenom', 'createdAt'],
    group: 'Modération',
    description:
      'Intentions de prière soumises par la communauté. Validation requise avant affichage.',
    listSearchableFields: ['texte', 'prenom'],
  },
  access: {
    read: intentionRead,
    create: intentionCreate,
    update: intentionUpdate,
    delete: intentionDelete,
  },
  hooks: {
    beforeValidate: [checkBadwordsIntention],
    beforeChange: [sanitizeTexte],
    afterChange: [feuilleHookIntentions, notifyIntentionWorkflow],
  },
  indexes: [{ fields: ['statut', 'createdAt'] }],
  fields: [
    {
      name: 'texte',
      type: 'textarea',
      label: "Texte de l'intention",
      required: true,
      maxLength: 500,
    },
    {
      name: 'anonyme',
      type: 'checkbox',
      label: 'Rester anonyme',
      defaultValue: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'prenom',
      type: 'text',
      label: 'Prénom',
      maxLength: 50,
      admin: {
        position: 'sidebar',
        condition: (data) => !data.anonyme,
      },
      // Note: we'll enforce required via a custom validate function if it's not anonyme
      validate: (
        val: string | null | undefined,
        { siblingData }: { siblingData: Record<string, unknown> },
      ) => {
        if (!siblingData.anonyme && !val) {
          return "Le prénom est requis si l'intention n'est pas anonyme."
        }
        return true
      },
    },
    {
      name: 'statut',
      type: 'select',
      label: 'Statut de modération',
      required: true,
      defaultValue: 'pending',
      index: true,
      admin: {
        position: 'sidebar',
      },
      options: [
        { label: 'En attente', value: 'pending' },
        { label: 'Approuvée', value: 'approved' },
        { label: 'Rejetée', value: 'rejected' },
      ],
    },
    {
      name: 'flaggedForModeration',
      type: 'checkbox',
      label: "Signalé par l'auto-modération",
      defaultValue: false,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description:
          'Coché automatiquement si des mots inappropriés sont détectés lors de la soumission.',
      },
    },
  ],
}
