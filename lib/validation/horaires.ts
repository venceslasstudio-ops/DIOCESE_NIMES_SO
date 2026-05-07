import { z } from 'zod'

const JOURS = [
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
  'dimanche',
] as const

const heureRegex = /^([01]\d|2[0-3]):[0-5]\d$/

export const HoraireSemaineSchema = z.object({
  jour: z.enum(JOURS),
  heure: z.string().regex(heureRegex, 'Heure attendue au format HH:MM (24h)'),
})

export const HorairesSchema = z.object({
  samedi: z
    .union([z.string().regex(heureRegex), z.null()])
    .optional(),
  dimanche: z
    .union([z.string().regex(heureRegex), z.null()])
    .optional(),
  semaine: z.array(HoraireSemaineSchema).default([]),
})

export type Horaires = z.infer<typeof HorairesSchema>
