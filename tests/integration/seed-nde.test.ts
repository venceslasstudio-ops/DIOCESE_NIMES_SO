import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { getPayload } from 'payload'

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import config from '../../payload.config'

import { seedParoisseFiche } from '../../scripts/seed/nde/paroisse-fiche'
import { seedEquipe } from '../../scripts/seed/nde/equipe'
import { seedGroupes } from '../../scripts/seed/nde/groupes'
import { seedEvenements } from '../../scripts/seed/nde/evenements'
import { seedIntentions } from '../../scripts/seed/nde/intentions'
import { seedVieParoisse } from '../../scripts/seed/nde/vie-paroisse'
import { seedAnnonces } from '../../scripts/seed/nde/annonces'
import { seedHomelies } from '../../scripts/seed/nde/homelies'
import { seedMedias } from '../../scripts/seed/nde/medias'
import { seedFeuilleParoissiale } from '../../scripts/seed/nde/feuille-paroissiale'

const RUN_DB = process.env.RUN_DB_INTEGRATION === '1'

describe.skipIf(!RUN_DB)('seed NDE (requires DB)', () => {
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

  it('seed complet et idempotent', async () => {
    // 1er run (séquentiel comme l'orchestrateur)
    const run1 = []
    run1.push(await seedParoisseFiche(payload))
    run1.push(await seedEquipe(payload))
    run1.push(await seedGroupes(payload))
    run1.push(await seedEvenements(payload))
    run1.push(await seedIntentions(payload))
    run1.push(await seedVieParoisse(payload))
    run1.push(await seedAnnonces(payload))
    run1.push(await seedHomelies(payload))
    run1.push(await seedMedias(payload))
    run1.push(await seedFeuilleParoissiale(payload))
    const created1 = run1
      .flat()
      .filter((r) => r && (r as { operation?: string }).operation === 'created').length

    // 2e run (idempotence)
    const run2 = []
    run2.push(await seedParoisseFiche(payload))
    run2.push(await seedEquipe(payload))
    run2.push(await seedGroupes(payload))
    run2.push(await seedEvenements(payload))
    run2.push(await seedIntentions(payload))
    run2.push(await seedVieParoisse(payload))
    run2.push(await seedAnnonces(payload))
    run2.push(await seedHomelies(payload))
    run2.push(await seedMedias(payload))
    run2.push(await seedFeuilleParoissiale(payload))
    const created2 = run2
      .flat()
      .filter((r) => r && (r as { operation?: string }).operation === 'created').length
    expect(created2).toBe(0)

    // Vérification counts
    const paroisse = await payload.find({
      collection: 'paroisses',
      where: { slug: { equals: 'notre-dame-des-enfants' } },
      limit: 1,
      overrideAccess: true,
    })
    expect(paroisse.docs).toHaveLength(1)
    expect((paroisse.docs[0] as { statutEnrichissement?: string }).statutEnrichissement).toBe(
      'complet',
    )
    const ndeId = (paroisse.docs[0] as { id: number }).id

    const equipe = await payload.find({
      collection: 'utilisateurs',
      where: { paroisse: { equals: ndeId } },
      overrideAccess: true,
      limit: 100,
    })
    expect(equipe.totalDocs).toBeGreaterThanOrEqual(5)

    const groupes = await payload.find({
      collection: 'groupes',
      where: { paroisse: { equals: ndeId } },
      overrideAccess: true,
      limit: 100,
    })
    expect(groupes.totalDocs).toBeGreaterThanOrEqual(10)

    const evenements = await payload.find({
      collection: 'evenements',
      where: { paroisses: { contains: ndeId } },
      overrideAccess: true,
      limit: 100,
    })
    expect(evenements.totalDocs).toBeGreaterThanOrEqual(10)

    const intentions = await payload.find({
      collection: 'intentions-priere',
      where: { paroisse: { equals: ndeId } },
      overrideAccess: true,
      limit: 100,
    })
    expect(intentions.totalDocs).toBeGreaterThanOrEqual(3)

    const vieParoisse = await payload.find({
      collection: 'vie-paroisse',
      where: { paroisse: { equals: ndeId } },
      overrideAccess: true,
      limit: 100,
    })
    expect(vieParoisse.totalDocs).toBeGreaterThanOrEqual(3)
  })
})
