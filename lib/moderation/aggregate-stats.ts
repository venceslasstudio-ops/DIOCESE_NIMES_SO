import type { Payload } from 'payload'

export async function getModerationStats(payload: Payload) {
  const [pending, resolvedToday, _medianTimeMs] = await Promise.all([
    payload.count({
      collection: 'moderation-tickets',
      where: { statut: { equals: 'en_attente' } },
    }),
    payload.count({
      collection: 'moderation-tickets',
      where: {
        and: [
          { statut: { equals: 'resolu' } },
          {
            updatedAt: {
              greater_than: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
            },
          },
        ],
      },
    }),
    Promise.resolve({ totalDocs: 0 }), // median time requires custom aggregation
  ])

  return {
    pending: pending.totalDocs,
    resolvedToday: resolvedToday.totalDocs,
    medianTimeMinutes: 0, // placeholder — would need raw SQL or post-processing
  }
}
