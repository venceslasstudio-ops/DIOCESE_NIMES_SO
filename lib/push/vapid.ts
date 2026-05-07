import { z } from 'zod'

import { getEnv } from '@/lib/env'

const vapidSchema = z.object({
  publicKey: z.string().min(1, 'VAPID_PUBLIC_KEY manquante'),
  privateKey: z.string().min(1, 'VAPID_PRIVATE_KEY manquante'),
  subject: z.string().min(1, 'VAPID_SUBJECT manquant'),
})

export type VapidKeys = z.infer<typeof vapidSchema>

export function getVapidKeys(): VapidKeys {
  const env = getEnv()
  const result = vapidSchema.safeParse({
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
    subject: env.VAPID_SUBJECT,
  })
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  • ${String(i.path[0])}: ${i.message}`)
      .join('\n')
    throw new Error(`VAPID config invalide :\n${issues}`)
  }
  return result.data
}

export function getVapidPublicKey(): string {
  return getVapidKeys().publicKey
}
