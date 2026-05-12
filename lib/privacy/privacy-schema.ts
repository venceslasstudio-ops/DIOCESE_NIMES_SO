import { z } from 'zod'

export const privacyPrefsSchema = z.object({
  version: z.literal(1).default(1),
  profileVisibility: z.enum(['private', 'paroisse', 'verifies', 'public']).default('paroisse'),
  messageFromWhom: z.enum(['nobody', 'paroisse', 'verifies']).default('paroisse'),
  vieParoisseDisplay: z.enum(['invisible', 'initial', 'full']).default('initial'),
  searchableInDirectory: z.boolean().default(false),
  showInBenevolatBoard: z.boolean().default(true),
  allowComments: z.boolean().default(true),
  cookies: z
    .object({
      analytics: z.boolean().default(true),
      preferences: z.boolean().default(true),
    })
    .default({ analytics: true, preferences: true }),
})

export type PrivacyPrefs = z.infer<typeof privacyPrefsSchema>

export const privacyPrefsPartialSchema = z.object({
  version: z.literal(1).optional(),
  profileVisibility: z.enum(['private', 'paroisse', 'verifies', 'public']).optional(),
  messageFromWhom: z.enum(['nobody', 'paroisse', 'verifies']).optional(),
  vieParoisseDisplay: z.enum(['invisible', 'initial', 'full']).optional(),
  searchableInDirectory: z.boolean().optional(),
  showInBenevolatBoard: z.boolean().optional(),
  allowComments: z.boolean().optional(),
  cookies: z
    .object({
      analytics: z.boolean().optional(),
      preferences: z.boolean().optional(),
    })
    .optional(),
})

export function getDefaultPrivacyPrefs(): PrivacyPrefs {
  return {
    version: 1,
    profileVisibility: 'paroisse',
    messageFromWhom: 'paroisse',
    vieParoisseDisplay: 'initial',
    searchableInDirectory: false,
    showInBenevolatBoard: true,
    allowComments: true,
    cookies: { analytics: true, preferences: true },
  }
}

export function normalizePrivacyPrefs(raw: unknown): PrivacyPrefs {
  const parsed = privacyPrefsSchema.safeParse(raw)
  if (parsed.success) return parsed.data
  return getDefaultPrivacyPrefs()
}
