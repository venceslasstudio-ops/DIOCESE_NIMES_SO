'use server'

import { z } from 'zod'
import { headers } from 'next/headers'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'
import type { PetitesAnnonce } from '@/payload-types'

const InputSchema = z.object({
  titre: z.string().min(3).max(80),
  description: z.string().min(10).max(500),
  categorie: z.enum([
    'don',
    'vente',
    'recherche',
    'service',
    'covoiturage',
    'colocation-temporaire',
    'aide-bricolage',
    'autre',
  ]),
  prix: z.number().min(0).optional().nullable(),
  paroisse: z.union([z.string(), z.number()]),
  dateExpiration: z.string(), // ISO datetime, validated by Payload hook
  image: z.string().optional().nullable(), // URL de l'image hébergée
})

export type PublierPetiteAnnonceResult =
  | { success: true; statut: 'publiee' | 'en_attente'; id: string | number }
  | { success: false; error: string }

export async function publierPetiteAnnonce(
  rawInput: unknown,
): Promise<PublierPetiteAnnonceResult> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`pa:publish:${ip}`, 2, 3600)
  if (!allowed) {
    return { success: false, error: 'Trop de publications. Réessayez dans une heure.' }
  }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const authorizedRoles = [
    'utilisateur-verifie',
    'contributeur',
    'moderateur',
    'pretre',
    'super-admin',
  ]
  const userRole = typeof user.role === 'string' ? user.role : ''
  if (!authorizedRoles.includes(userRole)) {
    return { success: false, error: 'Votre compte doit être vérifié pour publier.' }
  }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) {
    return { success: false, error: 'Données invalides.' }
  }

  const data = parsed.data

  // Résoudre la paroisse : si string, c'est un slug → chercher l'ID
  let paroisseId: number | undefined
  if (typeof data.paroisse === 'string') {
    const payload = await getPayload()
    const paroisseResult = await payload.find({
      collection: 'paroisses',
      where: { slug: { equals: data.paroisse } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const paroisseDoc = paroisseResult.docs[0]
    if (paroisseDoc) {
      paroisseId = paroisseDoc.id
    }
  } else {
    paroisseId = data.paroisse
  }

  // Fallback sur la paroisse du profil utilisateur
  const userParoisseId =
    user.paroisse && typeof user.paroisse === 'object' ? user.paroisse.id : user.paroisse
  const finalParoisseId = paroisseId ?? userParoisseId ?? undefined

  if (!finalParoisseId) {
    return { success: false, error: 'Paroisse requise.' }
  }

  const payload = await getPayload()

  try {
    const created = await payload.create({
      collection: 'petites-annonces',
      data: {
        titre: data.titre,
        description: data.description,
        categorie: data.categorie,
        prix: data.prix ?? null,
        paroisse: finalParoisseId,
        auteur: user.id,
        dateExpiration: data.dateExpiration,
        image: data.image ?? null,
      },
      user: user as unknown as Parameters<typeof payload.create>[0]['user'],
    } as Parameters<typeof payload.create>[0])

    const statut = (created as PetitesAnnonce).statut

    logger.info(
      {
        op: 'petite-annonce.create',
        id: created.id,
        userId: String(user.id),
        categorie: data.categorie,
        paroisseId: finalParoisseId,
        statut,
        hasPhoto: !!data.image,
      },
      'Petite annonce créée',
    )

    return { success: true, statut: statut as 'publiee' | 'en_attente', id: created.id }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur lors de la création.'
    logger.warn({ op: 'petite-annonce.create.error', userId: String(user.id), error: msg })
    return { success: false, error: msg }
  }
}
