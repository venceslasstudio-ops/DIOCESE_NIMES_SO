'use server'

import { z } from 'zod'
import { headers } from 'next/headers'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'

const InputSchema = z.object({
  id: z.string().or(z.number()),
  motif: z.enum(['inapproprie', 'spam', 'hors_sujet', 'faux_profil', 'autre']),
  details: z.string().max(500).optional(),
})

export async function signalerPetiteAnnonce(
  rawInput: unknown,
): Promise<{ success: true } | { success: false; error: string }> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`pa:report:${ip}`, 5, 3600)
  if (!allowed) {
    return { success: false, error: 'Trop de signalements. Réessayez plus tard.' }
  }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const { id, motif, details } = parsed.data

  const payload = await getPayload()

  try {
    // Vérifier que l'annonce existe et est publiée
    const annonce = await payload.findByID({
      collection: 'petites-annonces',
      id: Number(id),
      depth: 0,
      overrideAccess: true,
    })
    if ((annonce as { statut?: string }).statut !== 'publiee') {
      return { success: false, error: 'Cette annonce ne peut pas être signalée.' }
    }

    // Vérifier que l'utilisateur n'a pas déjà signalé cette annonce dans les 24h
    const recent = await payload.find({
      collection: 'moderation-tickets',
      where: {
        and: [
          { type: { equals: 'annonce' } },
          { targetId: { equals: String(id) } },
          { signalePar: { equals: user.id } },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (recent.totalDocs > 0) {
      return { success: false, error: 'Vous avez déjà signalé cette annonce.' }
    }

    await payload.create({
      collection: 'moderation-tickets',
      data: {
        type: 'annonce',
        targetId: String(id),
        motif,
        details: details ?? '',
        signalePar: user.id,
        statut: 'en_attente',
      },
      overrideAccess: true,
    })

    logger.info(
      { op: 'petite-annonce.report', id, userId: String(user.id), motif },
      'Petite annonce signalée',
    )

    return { success: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur lors du signalement.'
    logger.warn({ op: 'petite-annonce.report.error', id, userId: String(user.id), error: msg })
    return { success: false, error: msg }
  }
}
