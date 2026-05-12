import { isModerateur, isSuperAdmin } from '@/lib/payload/access'
import { normalizePrivacyPrefs } from '@/lib/privacy/privacy-schema'
import { isBlocked } from '@/lib/blocked/is-blocked'
import { logger } from '@/lib/logger'

export interface CanSendMessageResult {
  ok: boolean
  reason?: string
}

/**
 * Vérifie si `from` peut envoyer un message à `to`.
 * Prend en compte :
 * - les préférences de messagerie de `to` (messageFromWhom)
 * - les blocages symétriques (isBlocked)
 * - le bypass modérateur / super-admin
 */
interface MessageUser {
  id?: string | number
  role?: string | null
  verifie?: boolean | null
  paroisse?: number | { id?: number } | null
  privacyPrefs?: unknown
}

export async function canSendMessage(
  from: MessageUser,
  to: MessageUser,
): Promise<CanSendMessageResult> {
  // Self-message
  if (String(from.id) === String(to.id)) {
    return { ok: false, reason: 'self-message' }
  }

  // Bypass modos
  if (
    isSuperAdmin(from as unknown as Parameters<typeof isSuperAdmin>[0]) ||
    isModerateur(from as unknown as Parameters<typeof isModerateur>[0])
  ) {
    return { ok: true }
  }

  const toPrefs = normalizePrivacyPrefs(to.privacyPrefs)

  // Check messageFromWhom preference
  if (toPrefs.messageFromWhom === 'nobody') {
    logger.info({ fromUserId: from.id, toUserId: to.id, reason: 'nobody' }, 'messagerie.denied')
    return { ok: false, reason: 'nobody' }
  }

  if (toPrefs.messageFromWhom === 'verifies') {
    if (from.verifie !== true) {
      logger.info(
        { fromUserId: from.id, toUserId: to.id, reason: 'not-verified' },
        'messagerie.denied',
      )
      return { ok: false, reason: 'not-verified' }
    }
  }

  if (toPrefs.messageFromWhom === 'paroisse') {
    if (from.verifie !== true) {
      logger.info(
        { fromUserId: from.id, toUserId: to.id, reason: 'not-verified' },
        'messagerie.denied',
      )
      return { ok: false, reason: 'not-verified' }
    }
    const same = sameParoisse(from, to)
    if (!same) {
      logger.info(
        { fromUserId: from.id, toUserId: to.id, reason: 'different-paroisse' },
        'messagerie.denied',
      )
      return { ok: false, reason: 'different-paroisse' }
    }
  }

  // Check block (symétrique)
  if (from.id !== undefined && to.id !== undefined) {
    const blocked = await isBlocked(from.id, to.id)
    if (blocked) {
      logger.info({ fromUserId: from.id, toUserId: to.id, reason: 'blocked' }, 'messagerie.denied')
      return { ok: false, reason: 'blocked' }
    }
  }

  return { ok: true }
}

function sameParoisse(
  a: { paroisse?: number | { id?: number } | null },
  b: { paroisse?: number | { id?: number } | null },
): boolean {
  const aId = extractParoisseId(a.paroisse)
  const bId = extractParoisseId(b.paroisse)
  return aId !== null && bId !== null && aId === bId
}

function extractParoisseId(p: number | { id?: number } | null | undefined): number | null {
  if (typeof p === 'number') return p
  if (p && typeof p === 'object' && 'id' in p) {
    const id = p.id
    if (typeof id === 'number') return id
  }
  return null
}
