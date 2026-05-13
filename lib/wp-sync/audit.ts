import type { Payload } from 'payload'
import { logger } from '../logger'

export async function logWpSyncAudit(
  payload: Payload,
  opts: {
    action:
      | 'wp.sync.success'
      | 'wp.sync.failure'
      | 'wp.sync.skipped'
      | 'wp.sync.kill-switch.toggled'
    targetId: string
    targetType: 'annonce' | 'evenement' | 'homelie'
    userId?: string
    extra?: Record<string, unknown>
  },
): Promise<void> {
  try {
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: opts.userId ?? 'system',
        action: opts.action,
        targetType: opts.targetType,
        targetId: opts.targetId,
        payloadDiff: opts.extra ?? {},
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.error({ err, targetId: opts.targetId }, 'WP Sync: audit log failed')
  }
}
