import { getPayload } from 'payload'
import config from '@payload-config'

/**
 * Écrit un AuditLog pour un événement backup / restore.
 * Utilise overrideAccess car les crons n'ont pas de user authentifié.
 */
export async function logBackupEvent(
  job: string,
  status: 'completed' | 'failed',
  meta?: {
    size?: number
    durationMs?: number
    count?: number
    error?: string
  },
): Promise<void> {
  const payload = await getPayload({ config })
  await payload.create({
    collection: 'audit-logs',
    data: {
      userId: 'system:cron',
      action: `backup.${job}.${status}`,
      targetType: 'backup',
      targetId: job,
      payloadDiff: {
        status,
        timestamp: new Date().toISOString(),
        ...meta,
      },
    },
    overrideAccess: true,
  })
}
