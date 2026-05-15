import { z } from 'zod'

export const NOTIF_TYPES = [
  'annonces',
  'homelies',
  'evenements',
  'missions',
  'intentions',
  'commentaires',
  'messages',
  'vieParoisse',
] as const

export type NotificationType = (typeof NOTIF_TYPES)[number]

const typeChannelSchema = z.object({
  push: z.boolean(),
  email: z.boolean(),
  inApp: z.boolean(),
})

const partialTypeChannelSchema = z.object({
  push: z.boolean().optional(),
  email: z.boolean().optional(),
  inApp: z.boolean().optional(),
})

export const notifPrefsSchema = z.object({
  version: z.literal(2),
  byType: z.object({
    annonces: typeChannelSchema,
    homelies: typeChannelSchema,
    evenements: typeChannelSchema,
    missions: typeChannelSchema,
    intentions: typeChannelSchema,
    commentaires: typeChannelSchema,
    messages: typeChannelSchema,
    vieParoisse: typeChannelSchema,
  }),
  byParoisse: z.record(z.string(), z.object({ enabled: z.boolean() })),
  digestEmail: z.object({
    enabled: z.boolean(),
    weekday: z.literal('wednesday'),
  }),
  quietHours: z.object({
    enabled: z.boolean(),
    start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Heure attendue au format HH:MM (24h)'),
    end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Heure attendue au format HH:MM (24h)'),
    tz: z.string().refine(
      (tz) => {
        try {
          return Intl.supportedValuesOf('timeZone').includes(tz)
        } catch {
          // Fallback for environments without Intl.supportedValuesOf
          try {
            Intl.DateTimeFormat(undefined, { timeZone: tz })
            return true
          } catch {
            return false
          }
        }
      },
      { message: 'Timezone IANA invalide' },
    ),
  }),
})

export type NotifPrefs = z.infer<typeof notifPrefsSchema>

// PATCH body schema: deep partial of the entire structure
export const patchNotifPrefsSchema = z.object({
  version: z.literal(2).optional(),
  byType: z
    .object({
      annonces: partialTypeChannelSchema.optional(),
      homelies: partialTypeChannelSchema.optional(),
      evenements: partialTypeChannelSchema.optional(),
      missions: partialTypeChannelSchema.optional(),
      intentions: partialTypeChannelSchema.optional(),
      commentaires: partialTypeChannelSchema.optional(),
      messages: partialTypeChannelSchema.optional(),
      vieParoisse: partialTypeChannelSchema.optional(),
    })
    .optional(),
  byParoisse: z.record(z.string(), z.object({ enabled: z.boolean() })).optional(),
  digestEmail: z
    .object({
      enabled: z.boolean().optional(),
      weekday: z.literal('wednesday').optional(),
    })
    .optional(),
  quietHours: z
    .object({
      enabled: z.boolean().optional(),
      start: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Heure attendue au format HH:MM (24h)')
        .optional(),
      end: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Heure attendue au format HH:MM (24h)')
        .optional(),
      tz: z
        .string()
        .refine(
          (tz) => {
            if (!tz) return true
            try {
              return Intl.supportedValuesOf('timeZone').includes(tz)
            } catch {
              try {
                Intl.DateTimeFormat(undefined, { timeZone: tz })
                return true
              } catch {
                return false
              }
            }
          },
          { message: 'Timezone IANA invalide' },
        )
        .optional(),
    })
    .optional(),
})

export type PatchNotifPrefsInput = z.infer<typeof patchNotifPrefsSchema>

export function getDefaultNotifPrefs(paroisseSlug?: string): NotifPrefs {
  const allTrue = { push: true, email: false, inApp: true }
  const allTrueCommentaires = { push: false, email: false, inApp: true }
  const allTrueMessages = { push: true, email: false, inApp: true }

  return {
    version: 2,
    byType: {
      annonces: { ...allTrue },
      homelies: { ...allTrue },
      evenements: { ...allTrue },
      missions: { ...allTrue },
      intentions: { ...allTrue },
      commentaires: { ...allTrueCommentaires },
      messages: { ...allTrueMessages },
      vieParoisse: { ...allTrue },
    },
    byParoisse: paroisseSlug ? { [paroisseSlug]: { enabled: true } } : {},
    digestEmail: { enabled: false, weekday: 'wednesday' },
    quietHours: {
      enabled: false,
      start: '22:00',
      end: '07:00',
      tz: 'Europe/Paris',
    },
  }
}
