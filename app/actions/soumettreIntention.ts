'use server'

import { getPayload } from '@/lib/payload/getPayloadHMR'
import { z } from 'zod'
import { headers } from 'next/headers'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

const intentionSchema = z
  .object({
    texte: z
      .string()
      .min(5, "L'intention est requise (min 5 caractères)")
      .max(500, 'Maximum 500 caractères'),
    anonyme: z.boolean().default(true),
    prenom: z.string().optional(),
  })
  .refine(
    (data) => {
      if (!data.anonyme && (!data.prenom || data.prenom.trim() === '')) {
        return false
      }
      return true
    },
    {
      message: 'Le prénom est requis',
      path: ['prenom'],
    },
  )

export async function soumettreIntention(data: z.infer<typeof intentionSchema>) {
  const reqHeaders = await headers()
  const ip = reqHeaders.get('x-forwarded-for') ?? reqHeaders.get('x-real-ip') ?? 'unknown'

  // Rate Limit Logic (3 / jour / IP)
  const windowSeconds = 24 * 60 * 60
  const { allowed } = await checkKVRateLimit(ip, 3, windowSeconds, 'intention_submitted')

  if (!allowed) {
    console.log(`[Rate Limit] intention_submitted - IP: ${ip} status: limit_exceeded`)
    return { success: false, error: 'Vous avez atteint la limite de 3 intentions par jour.' }
  }

  const parsed = intentionSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Erreur de validation' }
  }

  const payload = await getPayload()

  await payload.create({
    collection: 'intentions-priere',
    data: {
      texte: parsed.data.texte,
      anonyme: parsed.data.anonyme,
      prenom: parsed.data.anonyme ? null : parsed.data.prenom,
      statut: 'pending',
    },
  })

  console.log(`[Intention Submitted] IP: ${ip} status: success`)
  return { success: true }
}
