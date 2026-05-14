import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { getPayload } from 'payload'

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import config from '../../payload.config'

import {
  seedPlaceholderParoisse,
  seedPlaceholderGroupes,
  seedPlaceholderEvenements,
} from '../../scripts/seed/placeholders-4-paroisses'

const PARISHES = ['bethleem', 'caissargues', 'saint-pierre', 'saint-cesaire'] as const

const RUN_DB = process.env.RUN_DB_INTEGRATION === '1'

describe.skipIf(!RUN_DB)('seed placeholders (requires DB)', () => {
  let payload: Awaited<ReturnType<typeof getPayload>>

  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    interface DestroyableAdapter {
      destroy?: () => Promise<void> | void
    }
    const adapter = payload.db as unknown as DestroyableAdapter
    if (typeof adapter.destroy === 'function') await adapter.destroy()
  })

  it.each(PARISHES)(
    'paroisse %s a statutEnrichissement en-cours + groupes + evenements',
    async (slug) => {
      await seedPlaceholderParoisse(payload, slug)
      await seedPlaceholderGroupes(payload, slug)
      await seedPlaceholderEvenements(payload, slug)

      const paroisse = await payload.find({
        collection: 'paroisses',
        where: { slug: { equals: slug } },
        limit: 1,
        overrideAccess: true,
      })
      expect(paroisse.docs).toHaveLength(1)
      expect((paroisse.docs[0] as { statutEnrichissement?: string }).statutEnrichissement).toBe(
        'en-cours',
      )
      const paroisseId = (paroisse.docs[0] as { id: number }).id

      const groupes = await payload.find({
        collection: 'groupes',
        where: { paroisse: { equals: paroisseId } },
        overrideAccess: true,
        limit: 100,
      })
      expect(groupes.totalDocs).toBeGreaterThanOrEqual(1)
      expect(groupes.totalDocs).toBeLessThanOrEqual(3)

      const evenements = await payload.find({
        collection: 'evenements',
        where: { paroisses: { contains: paroisseId } },
        overrideAccess: true,
        limit: 100,
      })
      expect(evenements.totalDocs).toBeGreaterThanOrEqual(2)
      expect(evenements.totalDocs).toBeLessThanOrEqual(3)
    },
  )
})
