import { z } from 'zod'

export const VALID_PAROISSE_SLUGS = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
] as const

export type ParoisseSlug = (typeof VALID_PAROISSE_SLUGS)[number]

export const CalendarSourcesSchema = z.object({
  version: z.literal(1).default(1),
  paroisses: z.array(z.enum(VALID_PAROISSE_SLUGS)).max(5),
  types: z.array(z.enum(['messes', 'evenements', 'vieParoisse'])).max(3),
  liturgique: z.boolean().default(false),
  inscriptions: z.boolean().default(true),
})

export type CalendarSources = z.infer<typeof CalendarSourcesSchema>

export function getDefaultSources(userParoisseSlug?: string | null): CalendarSources {
  return {
    version: 1,
    paroisses:
      userParoisseSlug && VALID_PAROISSE_SLUGS.includes(userParoisseSlug as ParoisseSlug)
        ? [userParoisseSlug as ParoisseSlug]
        : [],
    types: ['messes', 'evenements', 'vieParoisse'],
    liturgique: false,
    inscriptions: true,
  }
}
