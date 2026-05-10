'use server'

import { z } from 'zod'
import { headers } from 'next/headers'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'

const InputSchema = z.object({
  inscriptionId: z.string().or(z.number()),
})

export async function annulerInscription(
  rawInput: unknown,
): Promise<{ success: true } | { success: false; error: string }> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`annulation:${ip}`, 10, 600)
  if (!allowed) return { success: false, error: 'Trop de tentatives. Réessayez dans 10 minutes.' }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const payload = await getPayload()
  const inscriptionIdNum = Number(parsed.data.inscriptionId)
  if (isNaN(inscriptionIdNum)) return { success: false, error: 'ID inscription invalide.' }

  try {
    const inscription = await payload.findByID({
      collection: 'inscriptions',
      id: inscriptionIdNum,
      depth: 0,
    })

    // RBAC should normally protect this, but let's do a double check
    // since we use user.role / id
    const utilisateurId =
      typeof inscription.utilisateur === 'object'
        ? inscription.utilisateur.id
        : inscription.utilisateur
    const isOwner = String(utilisateurId) === String(user.id)
    if (!isOwner && user.role !== 'super-admin') {
      return { success: false, error: 'Non autorisé.' }
    }

    if (inscription.statut === 'annulee') {
      return { success: false, error: 'Cette inscription est déjà annulée.' }
    }

    await payload.update({
      collection: 'inscriptions',
      id: inscriptionIdNum,
      data: { statut: 'annulee' },
    })

    logger.info({
      op: 'inscription.cancel',
      inscriptionId: inscriptionIdNum,
      userId: String(user.id),
    })

    return { success: true }
  } catch {
    return { success: false, error: 'Inscription introuvable ou erreur serveur.' }
  }
}
