import 'server-only'

import { getPayload } from '@/lib/payload/getPayloadHMR'

/**
 * Vérifie si un utilisateur est volontaire pour une mission donnée.
 * Ne retourne jamais la liste complète — RGPD compliant.
 */
export async function isUserVolunteerForMission(
  missionId: number | string,
  userId: number,
): Promise<boolean> {
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'missions',
    where: { id: { equals: missionId } },
    select: { volontaires: true },
    depth: 0,
    limit: 1,
  })
  const volontaires = docs[0]?.volontaires
  if (!Array.isArray(volontaires)) return false
  return volontaires.some((v) => (typeof v === 'number' ? v : (v as { id: number }).id) === userId)
}
