import { z } from 'zod'

export const verificationRequestSchema = z.object({
  paroisseId: z.number().int().positive(),
  nomComplet: z.string().min(2).max(80),
  commentOnMeConnait: z.string().max(300).optional(),
  source: z.enum(['onboarding', 'profil', 'qr-inauguration']).default('profil'),
  charteAcceptee: z.boolean().refine((v) => v, {
    message: 'Vous devez accepter la charte communautaire.',
  }),
})

export const verificationRejectSchema = z.object({
  motifRefus: z.string().min(1).max(500),
})

export type VerificationRequestInput = z.infer<typeof verificationRequestSchema>
export type VerificationRejectInput = z.infer<typeof verificationRejectSchema>
