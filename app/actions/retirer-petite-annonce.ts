'use server'

import { z } from 'zod'
import { headers } from 'next/headers'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'

const InputSchema = z.object({
  id: z.string().or(z.number()),
})

export async function retirerPetiteAnnonce(
  rawInput: unknown,
): Promise<{ success: true } | { success: false; error: string }> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`pa:retire:${ip}`, 10, 600)
  if (!allowed) {
    return { success: false, error: 'Trop de tentatives. Réessayez dans 10 minutes.' }
  }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const payload = await getPayload()
  const id = Number(parsed.data.id)

  // Vérifier que l'utilisateur est bien l'auteur
  const existing = await payload.findByID({
    collection: 'petites-annonces',
    id,
    depth: 0,
    overrideAccess: true,
  })

  const doc = existing as { auteur?: number | string | null; statut: string } | null
  if (!doc) return { success: false, error: 'Annonce introuvable.' }

  const auteurId = doc.auteur
  if (String(auteurId) !== String(user.id)) {
    return { success: false, error: "Vous n'êtes pas l'auteur de cette annonce." }
  }

  const currentStatut = doc.statut
  if (currentStatut !== 'publiee' && currentStatut !== 'en_attente') {
    return { success: false, error: "Cette annonce n'est pas retirable." }
  }

  await payload.update({
    collection: 'petites-annonces',
    id,
    data: { statut: 'retiree_auteur' },
    overrideAccess: true,
  })

  logger.info({ op: 'petite-annonce.retire', id, userId: String(user.id) })

  return { success: true }
}
