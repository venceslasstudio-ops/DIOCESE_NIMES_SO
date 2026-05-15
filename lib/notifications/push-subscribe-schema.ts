import { z } from 'zod'

/**
 * Schéma Zod strict pour la validation d'une subscription Web Push.
 * Format natif Web Push : { endpoint, keys: { p256dh, auth }, expirationTime }
 */
export const pushSubscriptionSchema = z.object({
  subscription: z.object({
    endpoint: z
      .string()
      .min(1, 'endpoint requis')
      .refine((val) => val.startsWith('https://'), {
        message: 'endpoint doit commencer par https://',
      }),
    keys: z.object({
      p256dh: z
        .string()
        .min(1, 'p256dh requis')
        .refine(
          (val) => {
            // base64url sans padding : 87-88 caractères
            const len = val.length
            return len >= 87 && len <= 88
          },
          {
            message: 'p256dh doit faire 87-88 caractères (base64url)',
          },
        ),
      auth: z
        .string()
        .min(1, 'auth requis')
        .refine(
          (val) => {
            // base64url sans padding : 22 caractères exactement
            const len = val.length
            return len >= 22 && len <= 24
          },
          {
            message: 'auth doit faire 22-24 caractères (base64url)',
          },
        ),
    }),
    expirationTime: z.number().nullable().optional(),
  }),
  userAgent: z.string().optional(),
})

export type PushSubscribeInput = z.infer<typeof pushSubscriptionSchema>

/**
 * Schéma pour la désinscription (optionnel : endpoint pour vérification).
 */
export const unsubscribeSchema = z.object({
  endpoint: z.string().optional(),
})

export type UnsubscribeInput = z.infer<typeof unsubscribeSchema>
