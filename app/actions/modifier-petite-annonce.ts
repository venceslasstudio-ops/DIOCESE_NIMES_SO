'use server'

import { z } from 'zod'
import { headers } from 'next/headers'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'

const InputSchema = z.object({
  id: z.string().or(z.number()),
  titre: z.string().min(3).max(80),
  description: z.string().min(10).max(500),
  image: z.string().optional().nullable(),
})

export async function modifierPetiteAnnonce(
  rawInput: unknown,
): Promise<{ success: true } | { success: false; error: string }> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`pa:edit:${ip}`, 10, 600)
  if (!allowed) {
    return { success: false, error: 'Trop de modifications. Réessayez dans 10 minutes.' }
  }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const payload = await getPayload()
  const { id, titre, description, image } = parsed.data

  // Vérifier que l'utilisateur est bien l'auteur
  const existing = await payload.findByID({
    collection: 'petites-annonces',
    id: Number(id),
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
    return { success: false, error: "Cette annonce n'est plus modifiable." }
  }

  const imageId = image != null ? (Number.isFinite(Number(image)) ? Number(image) : null) : null
  await payload.update({
    collection: 'petites-annonces',
    id: Number(id),
    data: { titre, description, image: imageId },
    overrideAccess: true,
  })

  logger.info({ op: 'petite-annonce.edit', id, userId: String(user.id) })

  return { success: true }
}
