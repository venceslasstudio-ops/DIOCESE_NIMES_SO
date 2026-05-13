import type { WpSyncProvider, WpPostInput, WpPostResult } from '../provider'
import { logger } from '../../logger'

/**
 * Provider de dégradation gracieuse : aucun appel réseau, ne persiste rien.
 *
 * Renvoie un wpPostId vide (sentinel) qui sera **rejeté** par
 * `isValidWpPostId()` côté `sync-document.ts` afin de garantir qu'aucun
 * doc n'est marqué `synced` à tort si le noop est activé par erreur en
 * production. Voir `lib/wp-sync/errors.ts`.
 */
export function createNoopProvider(): WpSyncProvider {
  return {
    create(input: WpPostInput): Promise<WpPostResult> {
      logger.info(
        { title: input.title, sourceType: input.sourceType },
        'WP Sync (noop): create skipped',
      )
      return Promise.resolve({ wpPostId: '', wpUrl: '', httpStatus: 204 })
    },
    update(wpPostId: string, input: WpPostInput): Promise<WpPostResult> {
      logger.info({ wpPostId, title: input.title }, 'WP Sync (noop): update skipped')
      return Promise.resolve({ wpPostId: '', wpUrl: '', httpStatus: 204 })
    },
    delete(wpPostId: string): Promise<void> {
      logger.info({ wpPostId }, 'WP Sync (noop): delete skipped')
      return Promise.resolve()
    },
    healthCheck() {
      return Promise.resolve({ ok: true, latencyMs: 0 })
    },
  }
}
