/**
 * Orchestrateur seed NDE — exécute tous les modules de seed en séquence.
 *
 * Usage : `pnpm seed:nde` ou `tsx scripts/seed/nde-paroisse.ts [--force]`
 */
import { getPayload } from 'payload'

import { seedParoisseFiche } from './nde/paroisse-fiche'
import { seedEquipe } from './nde/equipe'
import { seedGroupes } from './nde/groupes'
import { seedAnnonces } from './nde/annonces'
import { seedEvenements } from './nde/evenements'
import { seedHomelies } from './nde/homelies'
import { seedIntentions } from './nde/intentions'
import { seedVieParoisse } from './nde/vie-paroisse'
import { seedMedias } from './nde/medias'
import { seedFeuilleParoissiale } from './nde/feuille-paroissiale'

interface DestroyableAdapter {
  destroy?: () => Promise<void> | void
}

async function main() {
  if (process.env.NODE_ENV === 'production' && !process.env.SEED_FORCE_PRODUCTION) {
    throw new Error(
      'Seed NDE refusé en production. Positionner SEED_FORCE_PRODUCTION=true pour forcer.',
    )
  }

  const force = process.argv.includes('--force')
  const startedAt = Date.now()

  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  const config = (await import('../payload.config')).default
  const payload = await getPayload({ config })

  try {
    payload.logger.info({ startedAt: new Date(startedAt).toISOString() }, 'seed.nde.start')

    await seedParoisseFiche(payload, force)
    await seedGroupes(payload, force)
    await seedEvenements(payload, force)
    await seedIntentions(payload, force)
    await seedVieParoisse(payload, force)
    await seedAnnonces(payload, force)
    await seedHomelies(payload, force)
    await seedMedias(payload, force)
    await seedFeuilleParoissiale(payload, force)
    await seedEquipe(payload, force)

    const durationMs = Date.now() - startedAt
    payload.logger.info({ durationMs, summary: 'NDE seed completed' }, 'seed.nde.completed')

    try {
      await payload.create({
        collection: 'audit-logs',
        data: {
          action: 'seed.nde.completed',
          targetType: 'paroisses',
          targetId: 'nde-seed',
          userId: 'system',
          payloadDiff: { durationMs, env: process.env.NODE_ENV ?? 'unknown' },
        },
        overrideAccess: true,
      })
    } catch {
      payload.logger.warn('seed.nde.audit-log.failed')
    }
  } finally {
    const adapter = payload.db as unknown as DestroyableAdapter
    if (typeof adapter.destroy === 'function') await adapter.destroy()
  }
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error('❌ Échec du seed NDE :', err)
    process.exit(1)
  })
