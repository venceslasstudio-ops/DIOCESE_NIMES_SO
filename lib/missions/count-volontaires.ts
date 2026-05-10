import 'server-only'

import { getPayload } from '@/lib/payload/getPayloadHMR'

export async function countVolontaires(missionId: string | number): Promise<number> {
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'missions',
    where: { id: { equals: missionId } },
    select: { volontaires: true },
    limit: 1,
    depth: 0,
  })
  return Array.isArray(docs[0]?.volontaires) ? docs[0].volontaires.length : 0
}
