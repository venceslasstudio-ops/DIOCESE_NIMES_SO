import type { GlobalAfterChangeHook } from 'payload'

import { majorBumped } from '../lib/legal/semver'
import { logger } from '../lib/logger'

interface LegalDocShape {
  version?: string
  id?: string | number
  dernierePublicationParId?: string | number
}

interface LegalFlagShape {
  affectedDocs?: { doc?: string }[]
}

function asString(v: string | number | undefined): string {
  if (v === undefined) return ''
  return typeof v === 'string' ? v : String(v)
}

/**
 * afterChange hook : si major bump détecté, positionne le flag
 * `pendingBroadcast: true` sur le global `legal-revocation-flag`.
 * Crée aussi un audit log `legal.major-update-published`.
 */
export const maybeFlagMajorBump = (slug: string): GlobalAfterChangeHook => {
  return async ({ doc, previousDoc, req }) => {
    if (!previousDoc) return

    const prev = previousDoc as LegalDocShape
    const curr = doc as LegalDocShape
    const prevVersion = prev.version
    const currVersion = curr.version

    if (!prevVersion || !currVersion || prevVersion === currVersion) {
      return
    }

    let isMajor = false
    try {
      isMajor = majorBumped(prevVersion, currVersion)
    } catch {
      return
    }

    if (!isMajor) {
      // Minor ou patch : audit log seul
      try {
        await req.payload.create({
          collection: 'audit-logs',
          data: {
            userId: asString(curr.dernierePublicationParId),
            action: `legal.minor-update-published`,
            targetType: slug,
            targetId: asString(curr.id),
            payloadDiff: {
              previousVersion: prevVersion,
              currentVersion: currVersion,
            },
          },
          overrideAccess: true,
        })
      } catch (err) {
        logger.warn(
          { op: 'legal.minor-audit-failed', err: String(err), slug },
          'legal.minor-audit-failed',
        )
      }
      return
    }

    // Major bump : flag + audit log
    try {
      const flagRes: unknown = await req.payload.findGlobal({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Payload v3 slug type does not include dynamic legal globals
        slug: 'legal-revocation-flag' as any,
        overrideAccess: true,
      })
      const currentFlag = flagRes as LegalFlagShape | undefined

      const existingAffected = (currentFlag?.affectedDocs ?? [])
        .map((d) => d.doc)
        .filter((d): d is string => typeof d === 'string')
      const newAffectedDocs = Array.from(new Set([...existingAffected, slug]))

      await req.payload.updateGlobal({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Payload v3 slug type does not include dynamic legal globals
        slug: 'legal-revocation-flag' as any,
        data: {
          pendingBroadcast: true,
          broadcastCompleted: false,
          affectedDocs: newAffectedDocs.map((doc) => ({ doc })),
          targetVersion: currVersion,
          bumpedAt: new Date().toISOString(),
        },
        overrideAccess: true,
      })

      logger.info(
        {
          op: 'legal.major-bump-flagged',
          slug,
          prevVersion,
          currVersion,
        },
        'legal.major-bump-flagged',
      )
    } catch (err) {
      logger.error(
        { op: 'legal.major-bump-flag-failed', err: String(err), slug },
        'legal.major-bump-flag-failed',
      )
    }

    // Audit log
    try {
      await req.payload.create({
        collection: 'audit-logs',
        data: {
          userId: asString(curr.dernierePublicationParId),
          action: 'legal.major-update-published',
          targetType: slug,
          targetId: asString(curr.id),
          payloadDiff: {
            previousVersion: prevVersion,
            currentVersion: currVersion,
          },
        },
        overrideAccess: true,
      })
    } catch (err) {
      logger.warn(
        { op: 'legal.major-audit-failed', err: String(err), slug },
        'legal.major-audit-failed',
      )
    }
  }
}
