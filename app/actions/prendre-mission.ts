'use server'

import { z } from 'zod'
import { headers } from 'next/headers'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { countVolontaires } from '@/lib/missions/count-volontaires'
import { withMissionLock } from '@/lib/missions/with-mission-lock'
import { logger } from '@/lib/logger'
import { trackEvent } from '@/lib/analytics/plausible'

const InputSchema = z.object({
  missionId: z.string().min(1).or(z.number()),
})

export async function prendreMission(
  rawInput: unknown,
): Promise<{ success: true; statut: 'ouverte' | 'pourvue' } | { success: false; error: string }> {
  const h = await headers()
  const ip =
    h.get('cf-connecting-ip') ??
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    h.get('x-real-ip') ??
    'unknown'
  const { allowed } = await checkKVRateLimit(`prendre-mission:${ip}`, 5, 600)
  if (!allowed) return { success: false, error: 'Trop de tentatives. Réessayez dans 10 minutes.' }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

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
    return { success: false, error: 'Votre compte doit être vérifié pour participer.' }
  }

  const payload = await getPayload()
  const missionId = Number(parsed.data.missionId)
  if (isNaN(missionId)) return { success: false, error: 'ID mission invalide.' }

  // Sérialisation des opérations concurrentes : verrou consultatif Postgres
  // par missionId. Empêche la race condition read → modify → write entre
  // deux prises simultanées (cf. `lib/missions/with-mission-lock.ts`).
  return withMissionLock(payload, missionId, async () => {
    let mission
    try {
      mission = await payload.findByID({ collection: 'missions', id: missionId })
    } catch {
      return { success: false as const, error: 'Mission introuvable.' }
    }

    if (mission.statut !== 'ouverte') {
      return { success: false as const, error: 'Cette mission n\'est plus ouverte.' }
    }

    // Vérification unicité
    const currentVolontaires = Array.isArray(mission.volontaires) ? mission.volontaires : []
    const alreadyVolunteer = currentVolontaires.some((v) => {
      if (typeof v === 'number') return v === user.id
      return (v as { id?: number }).id === user.id
    })
    if (alreadyVolunteer) {
      return { success: false as const, error: 'Vous êtes déjà inscrit à cette mission.' }
    }

    // Vérification max volontaires
    if (mission.nbVolontairesMax && currentVolontaires.length >= mission.nbVolontairesMax) {
      return { success: false as const, error: 'Cette mission est complète.' }
    }

    const newVolontaires = [
      ...currentVolontaires.map((v) => (typeof v === 'number' ? v : (v as { id: number }).id)),
      user.id,
    ]

    await payload.update({
      collection: 'missions',
      id: missionId,
      data: { volontaires: newVolontaires },
    })

    // Transition automatique ouverte → pourvue
    const nbVolontaires = await countVolontaires(missionId)
    let nouveauStatut: 'ouverte' | 'pourvue' = 'ouverte'
    if (mission.nbVolontairesMin && nbVolontaires >= mission.nbVolontairesMin) {
      await payload.update({
        collection: 'missions',
        id: missionId,
        data: { statut: 'pourvue' },
      })
      nouveauStatut = 'pourvue'
      logger.info({
        op: 'mission.pourvueAuto',
        missionId,
        userId: String(user.id),
        nbVolontaires,
      })
    }

    logger.info({
      op: 'mission.prise',
      missionId,
      userId: String(user.id),
      nouveauStatut,
    })

    const paroisseSlug =
      (typeof mission.paroisse === 'object'
        ? (mission.paroisse as { slug?: string }).slug
        : '') ?? ''
    trackEvent('Mission Prise', {
      missionId: String(missionId),
      categorie: mission.categoriemission ?? 'autre',
      paroisse: paroisseSlug,
      urgence: mission.urgence ?? 'normale',
    })

    return { success: true as const, statut: nouveauStatut }
  })
}
