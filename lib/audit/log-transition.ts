import type { PayloadRequest, CollectionAfterChangeHook } from 'payload'

// Scope : AuditLogs enregistre les transitions de statut pour toutes les
// collections qui le souhaitent. Actuellement : Annonces (via logTransition)
// et ModerationTickets (via AuditLogAfterChange). Ne pas étendre sans
// une migration pour le nouveau targetType.

export interface TransitionAuditEntry {
  targetId: string | number
  targetType: string
  from: string
  to: string
  userId: string | number
  role?: string
  hasReason?: boolean
  extra?: Record<string, unknown>
}

export interface LegacyTransitionAuditEntry {
  annonceId: string | number
  from: string
  to: string
  userId: string | number
  role: string
  hasReason: boolean
}

export async function logTransition(
  req: PayloadRequest,
  entry: TransitionAuditEntry | LegacyTransitionAuditEntry,
): Promise<void> {
  const isLegacy = 'annonceId' in entry
  const targetId = isLegacy ? String(entry.annonceId) : String(entry.targetId)
  const targetType = isLegacy ? 'annonce' : entry.targetType

  try {
    await req.payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(entry.userId),
        action: 'statut_transition',
        targetType,
        targetId,
        payloadDiff: {
          from: entry.from,
          to: entry.to,
          ...(entry.role !== undefined ? { role: entry.role } : {}),
          ...(entry.hasReason !== undefined ? { hasReason: entry.hasReason } : {}),
          ...(!isLegacy && entry.extra ? { extra: entry.extra } : {}),
        },
      },
      overrideAccess: true,
    })
  } catch (err: unknown) {
    req.payload.logger.error({ err, targetId, targetType }, 'audit_log write failed')
  }
}

/**
 * Hook afterChange générique pour enregistrer les transitions de statut.
 * Utilisé par ModerationTickets. Enregistre un log quand `statut` change.
 */

export const AuditLogAfterChange: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  operation,
  collection,
  req,
}) => {
  if (!req.user) return doc as never

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = doc as Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const prev = previousDoc as Record<string, any> | undefined

  const dStatut = typeof d.statut === 'string' ? d.statut : undefined
  const prevStatut = prev ? (typeof prev.statut === 'string' ? prev.statut : undefined) : undefined
  const dId = d.id !== undefined ? String(d.id) : ''

  if (operation === 'update' && prevStatut && dStatut && dStatut !== prevStatut) {
    await logTransition(req, {
      targetId: dId,
      targetType: collection.slug,
      from: prevStatut,
      to: dStatut,
      userId: req.user.id,
      extra: { operation },
    })
  }
  return doc as never
}
