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

export async function retirerMission(
  rawInput: unknown,
): Promise<{ success: true; statut: 'ouverte' | 'pourvue' } | { success: false; error: string }> {
  const h = await headers()
  const ip =
    h.get('cf-connecting-ip') ??
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    h.get('x-real-ip') ??
    'unknown'
  const { allowed } = await checkKVRateLimit(`retirer-mission:${ip}`, 5, 600)
  if (!allowed) return { success: false, error: 'Trop de tentatives. Réessayez dans 10 minutes.' }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const payload = await getPayload()
  const missionId = Number(parsed.data.missionId)
  if (isNaN(missionId)) return { success: false, error: 'ID mission invalide.' }

  // Sérialisation des opérations concurrentes : verrou consultatif Postgres
  // par missionId (cf. `lib/missions/with-mission-lock.ts`).
  return withMissionLock(payload, missionId, async () => {
    let mission
    try {
      mission = await payload.findByID({ collection: 'missions', id: missionId })
    } catch {
      return { success: false as const, error: 'Mission introuvable.' }
    }

    const currentVolontaires = Array.isArray(mission.volontaires) ? mission.volontaires : []
    const isVolunteer = currentVolontaires.some((v) => {
      if (typeof v === 'number') return v === user.id
      return (v as { id?: number }).id === user.id
    })
    if (!isVolunteer) {
      return { success: false as const, error: 'Vous n\'êtes pas inscrit à cette mission.' }
    }

    const newVolontaires = currentVolontaires
      .map((v) => (typeof v === 'number' ? v : (v as { id: number }).id))
      .filter((id) => id !== user.id)

    await payload.update({
      collection: 'missions',
      id: missionId,
      data: { volontaires: newVolontaires },
    })

    // Si statut était pourvue et count < nbVolontairesMin → repasser à ouverte
    const nbVolontaires = await countVolontaires(missionId)
    let nouveauStatut: 'ouverte' | 'pourvue' = mission.statut as 'ouverte' | 'pourvue'
    if (
      mission.statut === 'pourvue' &&
      mission.nbVolontairesMin &&
      nbVolontaires < mission.nbVolontairesMin
    ) {
      await payload.update({
        collection: 'missions',
        id: missionId,
        data: { statut: 'ouverte' },
      })
      nouveauStatut = 'ouverte'
      logger.info({
        op: 'mission.reouverteAuto',
        missionId,
        userId: String(user.id),
        nbVolontaires,
      })
    }

    logger.info({
      op: 'mission.retrait',
      missionId,
      userId: String(user.id),
      nouveauStatut,
    })

    trackEvent('Mission Retrait', { missionId: String(missionId) })

    return { success: true as const, statut: nouveauStatut }
  })
}
