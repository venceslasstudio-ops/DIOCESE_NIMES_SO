import { getPayload } from '@/lib/payload/getPayloadHMR'

export async function getPlacesRestantes(
  evenementId: number,
  places: number | null,
): Promise<number | null> {
  if (places === null) return null

  const payload = await getPayload()

  const { docs } = await payload.find({
    collection: 'inscriptions',
    where: {
      and: [{ evenement: { equals: evenementId } }, { statut: { equals: 'active' } }],
    },
    limit: 1000,
  })

  const inscriptions = docs
  const totalInscrits = inscriptions.reduce((sum, ins) => sum + ins.adultes + (ins.enfants ?? 0), 0)

  return Math.max(0, places - totalInscrits)
}
