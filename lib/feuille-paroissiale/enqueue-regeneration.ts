/**
 * Queue en mémoire de debounce pour la régénération des feuilles paroissiales.
 *
 * ⚠️ Cloudflare Pages = stateless. Cette queue en mémoire ne survit pas
 * entre les invocations. Un cron fallback (Task 7) complète ce mécanisme.
 *
 * Stratégie :
 *   - Accumuler les demandes pendant FEUILLE_DEBOUNCE_MS (défaut 45 s).
 *   - Au timeout, exécuter UNE SEULE régénération.
 *   - triggerSource = premier trigger ; triggerDocId = dernier document.
 *   - Si un debounce est déjà en cours pour (slug, week), on accumule
 *     mais on NE RESET PAS le timer (évite la famine).
 */

import { logger } from '@/lib/logger'
import { getEnv } from '@/lib/env'
import { getWeekStartParis } from './week'

function getDebounceMs(): number {
  try {
    return getEnv().FEUILLE_DEBOUNCE_MS
  } catch {
    return 45000
  }
}

export type TriggerSource =
  | 'manual'
  | 'annonce'
  | 'evenement'
  | 'horaire'
  | 'intention'
  | 'vie-paroisse'
  | 'cron-fallback'

interface QueueEntry {
  paroisseSlug: string
  weekStart: Date
  source: TriggerSource
  triggerDocId?: string
  timer: ReturnType<typeof setTimeout>
}

const queue = new Map<string, QueueEntry>()

function makeKey(paroisseSlug: string, weekStart: Date): string {
  return `${paroisseSlug}:${weekStart.toISOString()}`
}

export function enqueueFeuilleRegeneration(opts: {
  paroisseSlug: string
  weekStart: Date
  source: TriggerSource
  triggerDocId?: string
}): void {
  const key = makeKey(opts.paroisseSlug, opts.weekStart)
  const existing = queue.get(key)

  if (existing) {
    // Accumuler : mettre à jour le triggerDocId avec le dernier,
    // mais ne PAS reset le timer (évite famine).
    existing.triggerDocId = opts.triggerDocId
    logger.info(
      {
        paroisseSlug: opts.paroisseSlug,
        weekStart: opts.weekStart.toISOString(),
        source: opts.source,
        triggerDocId: opts.triggerDocId,
      },
      'feuille.enqueue.coalesced',
    )
    return
  }

  const entry: QueueEntry = {
    paroisseSlug: opts.paroisseSlug,
    weekStart: opts.weekStart,
    source: opts.source,
    triggerDocId: opts.triggerDocId,
    timer: setTimeout(() => {
      void fireDebounced(key)
    }, getDebounceMs()),
  }

  queue.set(key, entry)
  logger.info(
    {
      paroisseSlug: opts.paroisseSlug,
      weekStart: opts.weekStart.toISOString(),
      source: opts.source,
      debounceMs: getDebounceMs(),
    },
    'feuille.enqueue.start',
  )
}

async function fireDebounced(key: string): Promise<void> {
  const entry = queue.get(key)
  if (!entry) return
  queue.delete(key)

  logger.info(
    {
      paroisseSlug: entry.paroisseSlug,
      weekStart: entry.weekStart.toISOString(),
      source: entry.source,
      triggerDocId: entry.triggerDocId,
    },
    'feuille.debounce.fire',
  )

  try {
    const { getPayload } = await import('payload')
    const config = (await import('@payload-config')).default
    const payload = await getPayload({ config })

    const { regenerateFeuille } = await import(
      /* webpackIgnore: true */
      './regenerate'
    )
    await regenerateFeuille({
      paroisseSlug: entry.paroisseSlug,
      weekStart: entry.weekStart,
      triggerSource: entry.source,
      triggerDocId: entry.triggerDocId,
      payload,
    })
  } catch (err) {
    logger.error(
      {
        paroisseSlug: entry.paroisseSlug,
        weekStart: entry.weekStart.toISOString(),
        err,
      },
      'feuille.debounce.error',
    )
  }
}

/**
 * Helper pour déduire la weekStart depuis une date quelconque.
 */
export function getWeekStartFromDate(date: Date): Date {
  return getWeekStartParis(date)
}

/**
 * Annule tous les timers en attente (utile principalement en tests).
 */
export function clearAllFeuilleTimers(): void {
  for (const entry of queue.values()) {
    clearTimeout(entry.timer)
  }
  queue.clear()
}

/**
 * Accès interne pour les tests (vérifier l'état de la queue).
 */
export function getQueueSize(): number {
  return queue.size
}
