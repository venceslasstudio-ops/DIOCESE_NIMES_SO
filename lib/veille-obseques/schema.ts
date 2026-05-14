import { z } from 'zod'

const PHONE_FR_REGEX = /^(?:\+33|0)[1-9](?:[ .\-]?\d{2}){4}$/

export const urgentContactSchema = z.object({
  nom: z
    .string()
    .min(2, 'Le nom doit contenir au moins 2 caractères.')
    .max(80, 'Le nom ne doit pas dépasser 80 caractères.'),
  telephone: z.string().regex(PHONE_FR_REGEX, 'Format de téléphone invalide (ex: 06 08 93 81 07).'),
  message: z.string().max(500, 'Le message ne doit pas dépasser 500 caractères.').optional(),
  _website: z.string().optional(),
})

export type UrgentContactInput = z.infer<typeof urgentContactSchema>
